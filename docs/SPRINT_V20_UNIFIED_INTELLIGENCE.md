# Bender v2.0 | Unified Intelligence sprint

Status: ACTIVE, December 3, 2026. Product direction approved by Chris. Read [North Star](NORTH_STAR.md) before any change.

## Baseline and scope
Production Bender v1.2: `5f4dd5df1cd2e0cf87423e0de9361e1f22ad62b3` (Vercel deployment `dpl_5zGPJFB3V1MBv73Sbb2mTjRYLxmx`). ResearchBets mounted v1.3 plus compact review: `0e906062cfd4b3364405f8e2dc047cd3afe6c10a` (integration deployment `dpl_8bhxKwS6oBmfHgqTdUbeRpyW9PGk`). Both are development branches, not merged main. Do not assume a green CI or complete mobile test.

| Priority | Deliverable | Status / acceptance |
| --- | --- | --- |
| P0 | Product constitution and agent instructions | Implemented in this change |
| P0 | Parent landing dashboard | Implemented in this change; root offers BTC, SPY, ResearchBets without an automatic redirect or provider requests |
| P0 | Market workspace routing | Implemented in this change; same existing chart engine at /markets.html, explicit BTC/SPY selection, Home and sports access |
| P0 | Universal navigation | In progress; verify all sports subpages have parent navigation and harmonize visual identity |
| P0 | Release consolidation | Pending; Bender PRs #1, #2, #4, #5 are stacked; ResearchBets #349–#351 stacked, #347–#348 independent. Compare, resolve CI, merge in dependency order only after validation |
| P0 | Full integration regression | Pending; test 320/375/390/768/1280px, iPhone Safari, stale/failed feeds, rapid market switching, screenshot 6-leg example, exact threshold semantics, session and review persistence |
| P1 | BTC/SPY historical intelligence | Pending; verified US settlement archive, historical coverage and point-in-time quote provenance, reproducible evaluation, no look-ahead |
| P1 | Shared evidence contracts | Pending; source, observed/retrieved time, scope, availability, evidence and uncertainty; do not flatten distinct market/contract semantics |
| P1 | ResearchBets multimodal extraction | Pending; explicit image processing consent, server-side credential/configuration, schema validation, local OCR fallback, rate and cost limits, real-image regression |
| P1 | Sports evidence coverage | Pending; validate historical stats, injuries, weather, event identity, source licensing, stale/unknown states; no fake live feed |
| P2 | Conversational research | Pending; shared read-only research UX after validated data, citations and permission checks |
| P2 | Evaluation and learning | Pending; permissioned history, calibrated out-of-sample performance, separate observations and verified results |

## Definition of done

A new visitor lands on Bender, chooses any capability, and can get back Home with one tap. Each workspace performs its actual core task without regressions. No dummy values or unsupported market claims. All release gates in the North Star are met, with exact commit and deployment evidence, or the sprint remains open. Current PRs remain reviewable and previous release remains recoverable.

## Non-goals

No new tickers, autonomous execution, unrelated sports features, new apps, duplicate engines, guaranteed edges, fake AI, or speculative monetization. Do not turn Bender into a sports-only platform or replace proven chart logic with a visual mockup. No blanket merging of untested branches.

## Change log

- Dec 3: establish product constitution, neutral parent homepage, market route, compatible market query selection and navigation tests. Deployment and full QA are separate gates.

- Dec 3 verification: dashboard commit `344e4ffb4bf1aef97cf15a55e0661f30683bb1ae` deployed as READY preview `dpl_2ERDDF5pbuoU9QpdbKuRnaXc62QK` (https://bender-lwwk7si92-christopher-s-ponces-projects.vercel.app). HTTP 200 for root (3 cards, no chart), both market workspace routes, ResearchBets, stylesheet and market-entry script. Preview BTC 5m and SPY 15m candle endpoints returned 720 and 535 bars respectively. Production left on previous known-good release. Updated sports contributor instructions in ResearchBets commit `484f27a66cf827bb8efe0c20af43c6f7093a6b5b`. Full browser, Python, sports and branch consolidation gates remain open.

- Dec 3, 2026, 20:01 Arizona: owner authorized public beta release. Production deployment `dpl_BhU86aLJw9AYM1EDyexkXPm3qkvz` READY on `344e4ffb4bf1aef97cf15a55e0661f30683bb1ae`; main domain https://bender-one-nu.vercel.app/ resolves to new dashboard. Prior rollback deployment `dpl_5zGPJFB3V1MBv73Sbb2mTjRYLxmx` retained. Production checks returned HTTP 200 for root, both market workspace routes, ResearchBets root/ingest/stress-test, CSS/entry script, BTC and SPY 5m/15m candle endpoints (Kraken/Yahoo Finance respectively), and both BTC contract endpoints (CONTRACT_VERIFIED). Build logs: Deployment completed; Build Completed in /vercel/output [3s]; # fail 0; # pass 81; # tests 81. This is beta release authorization, not closure of sprint gates. Chromium browser suite blocked by missing host libraries and expired sandbox; full mobile, sports interaction, universal navigation and branch/CI consolidation remain open. No historical or AI feature completion implied.

- Dec 3, 2026: universal parent navigation implemented in ResearchBets commit `1a24a49263a15f74d315fa04ede640d055b97bcb`, mounted deployment `dpl_8GqHTmWostmaviCeRGwYVGUGYDGP` READY, integration alias switched from `dpl_8bhxKwS6oBmfHgqTdUbeRpyW9PGk` (rollback). Verified HTTP 200 and server-rendered Bender workspace navigation with exact Home/BTC/SPY destinations on all eight production routes checked: root, BTC, SPY, ResearchBets, ingest, stress-test, today and review. Standalone ResearchBets conditional guard retained. Navigation unit tests added but not independently executed; full interactive mobile QA and CI/branch consolidation remain open. No AI or historical feature completion implied.

- Dec 3 consolidation: Bender main fast-forwarded from `6c6d077cde30452e8681379c9a0ef094970999fc` to `8a7e30b6cd1443e6f9ff4fbc938761e121c57121`; old main preserved at `archive/pre-v2-main-20261203`. Verified 180 commits ahead, zero behind; changes from deployed app commit `344e4ffb` to main are ledger-only. Exact checkout passed 81 Node tests and 30 Python tests. GitHub Actions jobs failed without runner/steps; browser suite blocked by Amazon Linux missing Chromium libraries and apt-get unavailable. This consolidation does not close mobile/CI gates. Independent ResearchBets PRs #347/#348 remain divergent and require review. ResearchBets combined check hit missing ripgrep, with parser (19) and parent navigation (2) tests passing separately in the ongoing suite. No sports main ref moved at this checkpoint.

- Dec 3: ResearchBets main fast-forwarded from `302989f35a67c4cff9981c8f97b9cdbf2974f30d` to `1a24a49263a15f74d315fa04ede640d055b97bcb` (146 commits ahead, zero behind). Old main archived as `archive/pre-v2-main-20261203`. Exact checkout on Node 24: typecheck completed; Vitest 776 passed/4 failed due solely to missing ripgrep. Installed ripgrep in isolated sandbox (no repo dependency change); all four registry guard tests passed on rerun. Convergence guard passed; lint output reached successful UI regression guard. Previously verified production integration deployment retained. Independent PRs #347 and #348 are divergent: #347 extends verified market actions; #348 overlaps current review/parser/structural safeguards but has unique changes requiring targeted diff review. Neither was blindly merged. GitHub-hosted runner and actual mobile browser QA remain open. Main consolidation is complete for both active release stacks, not all historical branches.

- Dec 3 evidence foundation: branch `sprint-v2-evidence-foundation`, code commit `a622e08653ec5073985f806c0b55fd65223b785b`, READY preview `dpl_G6fY5G9q5qhWSiJyCjefJtBJVbuS`. 85 JavaScript and 31 Python tests passed. All four preview candle endpoints returned HTTP 200 and versioned chart evidence: BTC 5m/15m 720 each, zero skipped slots within returned samples; SPY 5m 720, 15m 535, session breaks not classified as missing continuous slots. Counts are overlapping samples, not complete history. Bounded real US metadata capture for Nov 18 UTC reached 20 pages of 100 rows, 0 matching BTC 5m/15m IDs in that partial sample, no completed manifest. This is not evidence that no contracts existed. Raw capture is temporary sandbox data, not a durable archive; no raw provider payloads committed. Historical resolution and quote coverage, SPY session calendar, sports adapter and calibrated models remain pending. Production unchanged; browser/CI gates remain open. See `docs/EVIDENCE_CONTRACT.md`.
