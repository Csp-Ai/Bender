# Bender v2.1 release acceptance

A deployment marked Ready, a green unit suite, and a real iPhone pass are three different things. Record each result against the exact Bender and mounted ResearchBets commits. Leave anything not run marked **NOT RUN**.

## 1. Deployment checks

- Record UTC time, Bender commit/deployment, ResearchBets commit/deployment, and the rollback deployment for each.
- Run `node site/qa/release-smoke.cjs https://bender-one-nu.vercel.app/` once against the public release candidate or production. This makes 11 bounded, read-only GET requests. It checks navigation HTML and provider evidence, not browser interactions. No credentials, tickets, or account data are needed. A sports provider outage reports DEGRADED and exits nonzero; do not replace it with sample games.
- Run Bender's JavaScript and Python suites, and the affected ResearchBets tests, on the exact commits. Preserve browser fixture results separately from physical-device results.
- If GitHub Actions ends without starting a step, open the specific job's check annotation before editing the workflow. Restore runner eligibility and rerun on the exact candidate SHA, and use equivalent local evidence only as diagnostic context, not a pass.

## 2. Physical iPhone Safari sign-off

Open the protected candidate in Safari, not just a desktop viewport. Use the separate offline walkthrough for the same-origin navigation and OCR acceptance pass; do not count it as live feed acceptance. Start from a fresh private tab for first-run checks; record the device model and iOS version. Use a redacted local fixture with six known selections and keep the original outside Git. Don't submit or place any bets.

| Check | Pass criteria |
| --- | --- |
| Home and navigation | Home, BTC, SPY and Sports retain the same header; the Sports workspace identifies ResearchBets. Each workspace returns Home in one tap on the same origin. No horizontal scrolling or clipped primary controls. |
| BTC and SPY | In both workspaces switch 5m to 15m and back, then alternate BTC/SPY quickly. Labels, candles and latest timestamps stay aligned with the last selection. Verify completed bars, expected EMA colors, a usable chart gesture, and Past Reads after reload. |
| Data interruptions | In a controlled browser fixture, verify missing/stale feeds are labeled and recover without a reload. On iPhone, disconnect/reconnect or switch networks while loading; no stale quote should look current and the latest view should recover. SPY market-close is not a feed outage. |
| Polymarket handoff | On the BTC view, open the clearly labeled verified market link. On iPhone confirm it opens the expected contract or a truthful fallback, with no order submitted. Keep spot and official settlement distinct. |
| ResearchBets screenshot | From Home, open ResearchBets, upload one redacted six-selection screenshot, and compare all parsed rows with the fixture. Verify player/event, market, side, threshold and inclusive vs. strict wording; correct any candidate error before explicitly confirming once. |
| Pulse and return | Open Pulse directly from the confirmed slip, without an X-Ray detour. Import a second synthetic slip and reopen both exact tickets. Check stale/unsupported coverage and final-but-ungraded labels. No result is a sportsbook grade without verified settlement. |
| Autopsy and return | Open an old sample, explicitly choose and save marks on this device, and reopen it from Review. Missing and injury-covered outcomes remain distinct; saved user marks never become verified grades. Return Home in one tap. |
| X-Ray | Optional, with exactly the reviewed terms. Label missing source coverage and require no hidden original upload. Do not count the offline walkthrough as live X-Ray or provider verification. |

Record pass/fail with repro steps or redacted screenshots. Stop and fix wrong labels, false freshness, wrong ticket terms, data disclosure, or broken navigation before promoting. Recheck the affected path on the same candidate after any change.
