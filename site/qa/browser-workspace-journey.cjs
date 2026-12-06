"use strict";
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");

const SITE = path.join(__dirname, "..");
const SPORTS = new URL(process.env.BENDER_QA_SPORTS_ORIGIN || "http://127.0.0.1:3278");
assert.equal(SPORTS.hostname, "127.0.0.1", "Use a local mounted ResearchBets build");
assert.equal(SPORTS.protocol, "http:");
const types = { ".html": "text/html", ".css": "text/css", ".js": "application/javascript" };
const labels = ["Home", "BTC", "SPY", "Sports"];
const urls = ["/", "/markets.html?market=BTC", "/markets.html?market=SPY", "/research-bets"];

const gateway = http.createServer((req, res) => {
  const loc = new URL(req.url, "http://127.0.0.1");
  if (/^\/research-bets(?:\/|$)/.test(loc.pathname)) {
    const upstream = http.request({
      hostname: SPORTS.hostname, port: SPORTS.port, path: loc.pathname + loc.search,
      method: req.method, headers: req.headers,
    }, (data) => { res.writeHead(data.statusCode, data.headers); data.pipe(res); });
    upstream.on("error", () => { res.writeHead(502); res.end("Mounted sports QA app is unavailable"); });
    req.pipe(upstream);
    return;
  }
  const file = path.resolve(SITE, "." + (loc.pathname === "/" ? "/index.html" : loc.pathname));
  if (!file.startsWith(SITE + path.sep) || !types[path.extname(file)] || !fs.existsSync(file)) {
    res.writeHead(404); res.end("Not found"); return;
  }
  res.writeHead(200, { "Content-Type": types[path.extname(file)], "Cache-Control": "no-store" });
  fs.createReadStream(file).pipe(res);
});

async function main() {
  await new Promise(resolve => gateway.listen(0, "127.0.0.1", resolve));
  const base = "http://127.0.0.1:" + gateway.address().port;
  const browser = await chromium.launch({ args: ["--no-sandbox"], executablePath: process.env.BENDER_QA_CHROMIUM || undefined });
  try {
    for (const width of [320, 390, 768, 1280]) {
      const context = await browser.newContext({
        viewport: { width, height: 844 }, isMobile: width <= 390, hasTouch: width <= 390,
      });
      try {
        const page = await context.newPage();
        const errors = [];
        const requests = [];
        page.on("pageerror", (error) => errors.push(String(error)));
        await page.route("**/*", (route) => {
          const url = new URL(route.request().url());
          if (url.origin !== base) return route.abort();
          if (url.pathname.includes("/api/")) {
            requests.push({ path: url.pathname, body: route.request().postData() ?? "" });
            return route.fulfill({ status: 503, contentType: "application/json", body: '{"ok":false}' });
          }
          return route.continue();
        });
        await page.goto(base);
        const nav = () => page.getByRole("navigation", { name: "Bender workspaces", exact: true });
        let referenceBox;
        const shellCheck = async (active) => {
          // Streaming HTML can expose the link before Next's CSS finishes.
          // Missing CSS still fails; only measure after the checked stylesheet is applied.
          await page.waitForFunction(() => {
            const shell = document.querySelector('.bender-shell__nav');
            return shell && getComputedStyle(shell).display === 'grid';
          });
          assert.equal(await nav().count(), 1);
          const box = await nav().boundingBox();
          assert.ok(box);
          const fingerprint = [box.x, box.y, box.width, box.height].map(Math.round);
          if (!referenceBox) referenceBox = fingerprint;
          assert.deepEqual(fingerprint, referenceBox, "the shell does not shift between workspaces");
          const measured = await nav().getByRole("link").evaluateAll(links => links.map(link => {
            const range = document.createRange();
            range.selectNodeContents(link);
            const bounds = link.getBoundingClientRect();
            return { label: link.textContent, href: link.getAttribute("href"),
              active: link.getAttribute("aria-current"), top: bounds.top,
              height: bounds.height, lines: range.getClientRects().length, clip: link.scrollWidth > link.clientWidth };
          }));
          assert.deepEqual(measured.map(item => item.label), labels);
          assert.deepEqual(measured.map(item => item.href), urls);
          assert.deepEqual(measured.filter(item => item.active).map(item => item.label), [active]);
          assert.equal(new Set(measured.map(item => item.top)).size, 1, "tabs stay in a single row");
          assert.ok(measured.every(item => item.height >= 44 && item.lines === 1 && !item.clip));
          assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
          assert.equal(await page.getByRole("link", { name: "Bender home", exact: true }).count(), 1);
        };
        await shellCheck("Home");
        await nav().getByRole("link", { name: "BTC", exact: true }).click();
        await page.locator("#pair").waitFor();
        assert.equal(await page.locator("#pair").inputValue(), "BTC/USD");
        await shellCheck("BTC");
        await nav().getByRole("link", { name: "SPY", exact: true }).click();
        await page.waitForURL(/market=SPY/);
        assert.equal(await page.locator("#pair").inputValue(), "SPY");
        await shellCheck("SPY");
        if (width <= 768) {
          await page.getByRole("link", { name: "Quick read", exact: true }).click();
          assert.equal(new URL(page.url()).hash, "#quick-read");
          assert.ok(await page.locator("#quick-read").isVisible());
        }
        await nav().getByRole("link", { name: "Sports", exact: true }).click();
        await page.getByRole("heading", { name: "Follow your ticket", exact: true }).waitFor();
        await shellCheck("Sports");
        assert.ok(!requests.some(item => item.path.endsWith("/api/sports/slate")), "no automatic schedule request at Sports entry");
        if (width === 390 && process.env.BENDER_QA_CAPTURE_SPORTS) {
          await page.screenshot({ path: process.env.BENDER_QA_CAPTURE_SPORTS });
        }
        await page.getByRole("link", { name: "Import a screenshot", exact: true }).click();
        await page.getByRole("heading", { name: "Upload Your Parlay", exact: true }).waitFor();
        await shellCheck("Sports");
        await page.getByRole("button", { name: "Paste ticket", exact: true }).click();
        await page.getByPlaceholder("Paste each leg on a new line").fill("NFL Jordan Example over 49.5 receiving yards -110");
        await page.getByRole("button", { name: "Review extracted ticket" }).click();
        await page.getByRole("checkbox", { name: /I checked all 1 selections/ }).check();
        await page.getByRole("button", { name: "Open Pulse", exact: true }).click();
        await page.getByRole("heading", { name: "Selected reviewed ticket", exact: true }).waitFor();
        await shellCheck("Sports");
        assert.ok(!requests.some(item => /Jordan Example|49\.5/.test(item.body)), "reviewed text is not sent on navigation");
        await nav().getByRole("link", { name: "Sports", exact: true }).click();
        await page.getByText("Explore games and ticket research", { exact: true }).click();
        await page.getByRole("heading", { name: "Today’s verified games", exact: true }).waitFor();
        await page.waitForFunction(() => performance.getEntriesByType("resource").some(entry => entry.name.includes("/api/sports/slate")));
        await page.getByRole("link", { name: "Review an old slip", exact: true }).click();
        await page.getByRole("heading", { name: "Review an old slip", exact: true }).waitFor();
        await nav().getByRole("link", { name: "Home", exact: true }).click();
        await page.getByRole("heading", { name: "What's the move?", exact: true }).waitFor();
        await shellCheck("Home");
        assert.deepEqual(errors, []);
        console.log("Passed", width, "px: Home → BTC → SPY → Sports → intake → Pulse → old-slip intake → Home");
      } finally { await context.close(); }
    }
  } finally { await browser.close(); gateway.close(); }
}
main().catch(error => { console.error(error); gateway.close(); process.exitCode = 1; });
