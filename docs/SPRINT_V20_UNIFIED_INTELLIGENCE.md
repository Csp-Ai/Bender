# Bender v2.0 | Unified Intelligence sprint

Status: ACTIVE, December 3, 2026. Product direction approved by Chris. Read [North Star](NORTH_STAR.md) before any change.

## Current release baseline

Checked Dec 4, 2026 UTC. The [public Bender dashboard](https://bender-one-nu.vercel.app/) is a working beta, not a completed v2.0 release.

| Serving Bender | Commit (also on main at check) | Vercel deployment | Prior rollback |
| --- | --- | --- | --- |
| Bender parent and market workspaces | `5c39fd534b4b9844be96d5e4f3239f61d8057ed3` | `dpl_8dSGvxnE1t2VjqMHBfEjCqwJMGRJ` | `dpl_5zKwZeFowGXJVXHzwYHxdEZeUUx7` |
| Mounted ResearchBets | `547382353b1162f3697fcf5dc635581c49b87` | `dpl_9Buj5LA5KNQGVL6NkPnpsJ7adfug` | `dpl_8GqHTmWostmaviCeRGwYVGUGYDGP` |

Bender's public release and its main branch matched at the baseline check. The mounted sports deployment is separate from the standalone ResearchBets site. The original v1.x baselines below are historical.

| Priority | Deliverable | Current status / next proof |
| --- | --- | --- |
| P0 | Product constitution and parent landing | Live. Bender owns Home; BTC, SPY and ResearchBets are peer destinations. |
| P0 | Workspace routes and parent navigation | Live; route/HTML checks pass. Physical iPhone interactions and same-origin return from X-Ray are not signed off. |
| P0 | Release consolidation and hosted CI | Both main refs match the live pair at baseline. Legacy drafts are not required for shipping already-integrated code. Review divergent sports #347/#348 separately. Hosted jobs did not start; do not mark CI green. |
| P0 | Full integration regression | Open. Run [release acceptance](RELEASE_ACCEPTANCE.md), including iPhone Safari, stale/failed feeds, rapid switching, Polymarket handoff, redacted six-selection screenshot, threshold semantics and review persistence. |
| P1 | BTC/SPY historical intelligence | Open. Evidence windows are live, but official settlements, point-in-time historical quote coverage, durable archive and validated backtest remain unproven. |
| P1 | Shared evidence contracts and Evidence Brief | Chart and sports schedule evidence are live. On-demand brief is deterministic; ticket reasoning is not wired into live ticket review. |
| P1 | ResearchBets extraction and sports evidence | Local OCR/review and evidence adapters exist. Real iPhone path, exact market terms and expanded evidence coverage still need validation. Keep screenshots local by default; external vision remains out of scope for this pass. |
| P2 | Conversational research and learning | Deferred until release gates and evidence coverage are established. No connected model or calibrated forecasts claimed. |

Baseline verification: 91 JavaScript and 31 Python tests passed on the deployed Bender commit. BTC and SPY returned provider evidence on both 5m and 15m. NFL schedule returned a truthful unavailable response once and succeeded on retry; availability needs observation, not a claim of root cause. Browser GETs do not close physical-device or hosted CI gates.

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

- Dec 3: owner authorized release of evidence foundation. Vercel production `dpl_5zKwZeFowGXJVXHzwYHxdEZeUUx7` READY at tested code commit `a622e08653ec5073985f806c0b55fd65223b785b`; previous `dpl_BhU86aLJw9AYM1EDyexkXPm3qkvz` retained for rollback. Verified public alias and 11 HTTP 200 responses: root, BTC/SPY workspaces, ResearchBets root/ingest, four candle endpoints (evidence schema v1, samples 720/720/720/535), two contract endpoints (CONTRACT_VERIFIED). Evidence branch fast-forwarded into main at `e05e9bbedeb285f77a149cac58c5b41a3112017a`, whose only difference from tested code is documentation. Chart evidence is an API addition, not yet a new dashboard UI; sports evidence adapter, durable historical archive, verified resolution data, model calibration, interactive browser acceptance and CI remain pending.

- Dec 3: ResearchBets shared evidence adapter released on commit `547382353b1162f3697fcf5dc635636581c49b87`, main fast-forwarded. Node 24 typecheck and full Vitest run: 245 files, 784/784 tests passed. Mounted deployment `dpl_9Buj5LA5KNQGVL6NkPnpsJ7adfug` READY, previous `dpl_8GqHTmWostmaviCeRGwYVGUGYDGP` retained. Eight production GET routes returned HTTP 200 including BTC/SPY chart evidence and NFL schedule evidence schema v1; same-origin parent navigation remains. Extraction and per-leg context evidence added and unit-tested but live POST/browser path not independently verified. No extra provider calls. API-level shared standard spans three capabilities, not yet common AI runtime or visible evidence UI. Verified market terms, durable historical archive, CI, mobile acceptance and model calibration remain open. See EVIDENCE_CONTRACT.md.

- Dec 3: deterministic Intelligence Engine v1 implemented with shared pure reasoning for chart, schedule, extraction and ticket context evidence. New secondary parent Evidence Brief uses existing GET endpoints only on user request. Ticket reasoning not yet connected to live ticket UI. No LLM, historical completeness or calibrated model claim. Preview tests and production release remain separate. See INTELLIGENCE_ENGINE.md.

- Dec 4 UTC release-readiness pass: refreshed the baseline and added a repeatable 11-check live smoke script plus an iPhone sign-off checklist. The public baseline passed all 11 checks on this run; earlier transient NFL unavailability still stands. The candidate passed 94 JavaScript tests (including three new smoke-harness fixture tests) and 31 Python tests locally. Hosted Actions and physical iPhone sign-off remain open. No production routing or application behavior changed in this pass.

- Dec 4 UTC browser verification: the release candidate passed 5/5 Chromium layout and interaction scenarios (320–1280 px) and 7/7 failure/recovery scenarios using mocked market feeds. This does not verify Apple Safari, the external app handoff, or the real screenshot-to-X-Ray path. Those remain open.
