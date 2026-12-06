# Bender browser stress checks (optional, isolated)

These Playwright scripts use a **local HTTP server and mocked read-only upstream API responses**. They do not place orders, touch user accounts, or load-test Polymarket's production systems.

From the `site/` directory on a machine supporting Chromium:

```bash
npm install --no-save --no-package-lock playwright@1.58.2
npx playwright install chromium
npm run qa:browser
```

The package's regular `npm test` suite remains dependency-free and is run during Vercel preview builds. Playwright is *not* installed or launched during ordinary user browsing.

- `browser-layout.cjs`: 320, 375, 390, 768, and 1280px views; checks for horizontal overflow, script errors, quote/target rendering, BTC/SPY and real/practice switches, 5/15-minute switching, Past Reads and primary link.
- `browser-faults.cjs`: deliberately missing, stale and impossible quotes; twenty rapid timeframe toggles; interrupted candle feed and recovery; absent market; local journal persistence and no-trade labels.

Test scripts assert on the DOM. The API payloads are deterministic fixtures, *not real settlement data or live performance statistics*. Browser automation cannot reproduce every iOS Safari/WebView app-link behavior; verify the final Polymarket handoff on Omar's physical iPhone.

The layout script can write an optional debug screenshot to `/tmp/bender-375.png`. Any test failure exits nonzero. A failed browser installation or missing system library is an environment limitation, not proof the site passed.

These checks are **not** a sustained concurrency/load test. For market feed capacity or provider rate limits, use explicit rate-limited staging tests and provider permissions rather than hammering third-party APIs.

To run the same fixture suite against a preinstalled compatible Chromium instead of the default Playwright browser, set `BENDER_QA_CHROMIUM` to its executable path. The production runtime does not read this option.

The outage checks exercise a refresh without changing instrument, verify that the old canvas and indicators are removed, and reject a BTC response to a SPY request. The Evidence Brief checks that the same mismatch also yields no observations in the brief. Calendar tests cover the reviewed 2026–2028 NYSE core schedule, including a holiday and early close. Scheduled hours do not prove an unscheduled halt or data completeness.

For an exact protected pairing, stage a preview-only deployment artifact with all ResearchBets rewrites set to one immutable preview hostname and a generated `preview-pair.json` containing its `sportsOrigin` and `sportsCommit`. Tests reject mixed origins or a pairing manifest outside Vercel Preview. The tracked production rewrite manifest must stay unchanged. A built parent does not establish that its protected child routes can be accessed or that live sports progress is verified.

### Same-origin workspace journey

Start the matching ResearchBets candidate in production mode with
`RESEARCHBETS_BENDER_MOUNT=1` on `127.0.0.1:3278`. With Playwright installed,
run `node qa/browser-workspace-journey.cjs` from `site/`. The test runs both
candidates behind one local origin and covers Home, BTC, SPY, Sports, ticket
intake, Pulse, old-slip intake and return home. At 320, 390, 768 and 1280 CSS
pixels it checks active state, one-line 44px tabs, no horizontal page overflow,
and the exact links. No live provider or real slip is used. This is not hosted
preview routing validation or physical Safari acceptance.

## Public release smoke check

From the repository root, run `node site/qa/release-smoke.cjs [deployment URL]`.
This makes one bounded read-only pass through release routes and provider
evidence. Degradation exits nonzero. Do not use this live-data script to
certify the offline device walkthrough. See [release acceptance](../../docs/RELEASE_ACCEPTANCE.md).
