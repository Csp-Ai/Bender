# Bender v2.0 release acceptance

A deployment marked Ready, a green unit suite, and a real iPhone pass are three different things. Record each result against the exact Bender and mounted ResearchBets commits. Leave anything not run marked **NOT RUN**.

## 1. Deployment checks

- Record UTC time, Bender commit/deployment, ResearchBets commit/deployment, and the rollback deployment for each.
- Run `node site/qa/release-smoke.cjs https://bender-one-nu.vercel.app/` once against the public release candidate or production. This makes 11 bounded, read-only GET requests. It checks navigation HTML and provider evidence, not browser interactions. No credentials, tickets, or account data are needed. A sports provider outage reports DEGRADED and exits nonzero; do not replace it with sample games.
- Run Bender's JavaScript and Python suites, and the affected ResearchBets tests, on the exact commits. Preserve browser fixture results separately from physical-device results.
- If GitHub Actions ends without starting a step, open the specific job's check annotation before editing the workflow. Restore runner eligibility and rerun on the exact candidate SHA, or record the owner's explicit exception and equivalent test evidence.

## 2. Physical iPhone Safari sign-off

Open the public candidate in Safari, not just a desktop viewport. Start from a fresh private tab for first-run checks; record the device model and iOS version. Use a redacted local fixture with six known selections and keep the original outside Git. Don't submit or place any bets.

| Check | Pass criteria |
| --- | --- |
| Home and navigation | Dashboard initially presents BTC, SPY and ResearchBets. Each workspace returns to Home in one tap. ResearchBets stays under the same domain. No horizontal scrolling or clipped primary controls. |
| BTC and SPY | In both workspaces switch 5m to 15m and back, then alternate BTC/SPY quickly. Labels, candles and latest timestamps stay aligned with the last selection. Verify completed bars, expected EMA colors, a usable chart gesture, and Past Reads after reload. |
| Data interruptions | In a controlled browser fixture, verify missing/stale feeds are labeled and recover without a reload. On iPhone, disconnect/reconnect or switch networks while loading; no stale quote should look current and the latest view should recover. SPY market-close is not a feed outage. |
| Polymarket handoff | On the BTC view, open the clearly labeled verified market link. On iPhone confirm it opens the expected contract or a truthful fallback, with no order submitted. Keep spot and official settlement distinct. |
| ResearchBets screenshot | From Home, open ResearchBets, upload one redacted six-selection screenshot, and compare all parsed rows with the fixture. Verify player/event, market, side, threshold and inclusive vs. strict wording; correct any candidate error before explicitly confirming once. |
| Ticket X-Ray and return | X-Ray shows those same six confirmed selections, distinguishes unknown context from verified terms, and offers no fabricated results. Check back/reload behavior according to session rules. Verify no original is uploaded without explicit action, then return Home in one tap. |

Record pass/fail with repro steps or redacted screenshots. Stop and fix wrong labels, false freshness, wrong ticket terms, data disclosure, or broken navigation before promoting. Recheck the affected path on the same candidate after any change.
