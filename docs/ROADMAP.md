# Bender roadmap

**Current sprint:** [v2.1 Evidence-Powered Intelligence](SPRINT_V20_UNIFIED_INTELLIGENCE.md). All decisions are governed by the [North Star](NORTH_STAR.md). The sections below preserve the historical sprint record; checked items indicate implementation at that time, not current end-to-end validation. Use the active ledger for pending work, release status and priorities.


## Shipped
- [x] BTC/USD live 5-minute and 15-minute chart checks using completed Kraken candles
- [x] Plain-English analysis and 8-factor directional rule score
- [x] Focus site navigation on BTC and SPY, with stock-data warnings
- [x] Practice mode explicitly marked fake
- [x] Manual handoff to Polymarket

## SPY data
- [ ] Add Alpaca credentials to Vercel (securely, server-side) to enable SPY live bars
- [ ] Verify IEX coverage/limits and market-hours behavior against expected prices
- [ ] Add full-market data if needed with appropriate provider plan

## Contract-specific integration
- [ ] Fetch active BTC Polymarket 5m/15m contracts and verify their exact settlement rules
- [ ] Discover actual SPY contract formats rather than assuming they are rolling 5m/15m Up/Down
- [ ] Show price to beat, time left, outcome costs, and execution fees with provenance
- [ ] Compare contracts with reference feeds where legally and technically available

## Evidence-first signal refinement
- [ ] Historical capture and no-look-ahead paper evaluation on resolved contract outcomes
- [ ] Track precision, reliability, false positives, and "pass" decisions
- [ ] Calibrate conditional probabilities only after rigorous holdout analysis
- [ ] Alert on new setups only, suppress stale/duplicate notifications

## Guardrails
- [ ] Verify the deployed browser UI end-to-end on mobile and desktop
- [ ] Repair GitHub/Vercel integration for automatic deploys
- [ ] No live order execution, wallet credentials, or implied guaranteed profitability


## Live Polymarket US contract tracking (v0.5)
- [x] Add BTC 5m and 15m contract lookup using official read-only US API
- [x] Validate current time window, asset, horizon and Up/Down contract type
- [x] Display official market opening target, expiration countdown, and BBO-derived indicative Up/Down buy prices when provided
- [x] Show a clear warning that Kraken chart prices are not BRTI settlement reference prices
- [x] Show unavailability without substituting made-up numbers
- [ ] Confirm discovery and quote feed live end-to-end; review errors and tighten retry logic if needed
- [ ] Obtain lawful reliable live BRTI reference price feed and compare to official target
- [ ] Track actual outcome performance and contract pricing before attempting probabilities

## v0.6 refinements
- [x] Move the contract ahead of the chart summary
- [x] Consolidate repeated commentary into one quick read
- [x] Put all eight indicator checks and levels in expandable details
- [x] Add reference-price status plus comparison panel
- [x] Implement official, authenticated CF Benchmarks BRTI latest-value adapter with stale-data rejection
- [ ] Obtain data access and an explicit distribution license before enabling the reference feed
- [ ] Verify actual index readings and contract matching end-to-end once authorized
- [ ] Develop robust exact 60-second opening/closing window aggregation, not a single-tick substitute
- [ ] Record prior signals and resolved contract outcomes; backtest before probability estimates

## v0.7 usability pass
- [x] Remove duplicate DOM chart-summary IDs
- [x] Add live Kraken BTC ticker with public Coinbase spot fallback
- [x] Display spot-vs-BRTI-target comparison as an explicitly approximate difference
- [x] Recheck BTC spot every five seconds while the page is active
- [x] Add read-only best bid/ask, book and last-trade context tiers with distinct labels
- [x] Link exact verified event via HTTPS for mobile app handoff where supported
- [x] Add public Yahoo Finance 5m/15m SPY feed with optional Alpaca fallback
- [ ] Confirm app-link routing on Omar's exact device and browser
- [ ] Verify stock-feed reliability at market open and during the trading session
- [ ] Validate quote spread, staleness and displayed order prices in live market snapshots
- [ ] Paper-track model outputs vs resolved contracts before interpreting the trend score as a trading edge

## v0.8 chart freshness and timestamps
- [x] Correct opening timestamps to show actual last candle close time and local date/time zone
- [x] Recheck completed chart candles every 15 seconds with no API caching
- [x] Revalidate freshness each second, refresh on page return, and mark overdue candles delayed
- [x] Suppress stale directional signals and old score rather than implying live accuracy
- [x] Differentiate SPY regular session, closed market, and delayed intraday candles
- [x] Keep the price readable on narrow phones
- [ ] Verify the new 5-minute and 15-minute close times on Omar's iPhone in Safari

## v0.9 historical intelligence and contract-readiness foundation (review branch)
- [x] Split verified contract discovery and quote retrieval into separate endpoints; make first contract metadata visible without order-book latency
- [x] Show quote pending/available/stale states and explicit no-verified-edge disclosure
- [x] Add bounded per-venue historical metadata backfill, immutable raw archives, normalized JSONL, checkpoint manifests and coverage audit
- [x] Add strict verified-outcome-only descriptive sequence metrics and read-only signal snapshot validation
- [x] Add Node and Python regression tests to repository test workflow
- [ ] Validate public API pagination and response schemas end-to-end against real archived days
- [ ] Obtain verified US settlement outcomes and timestamped historical quote/fill data before backtesting entry/exit profitability
- [ ] Build full chart signal capture/persistent journal; current helper is local, not a deployed store
- [ ] Run chronological holdout models and calibration; no modeled probabilities in production until validated
- [ ] Resolve failing GitHub Actions runner/workflow environment; current job results fail without accessible step logs
- [ ] Review and merge PR, then verify production deployment and Omar's iOS behavior

## v0.9.1 old LFGI chart alignment (review branch)
- [x] 9 EMA green, 20 EMA yellow, 50 EMA orange, 200 EMA red on price chart
- [x] Show 200 EMA already calculated by the long-term structure vote
- [x] Keep EMA smoothing compatible with signed MACD histograms and test it
- [x] Four-item legend wraps on narrow phones, without replacing candlestick direction colors
- [ ] Review actual chart readability on Omar's iPhone in a live five- and fifteen-minute session
- [ ] Evaluate independent LFGI overlays (VWAP bands, pivots, support/resistance) in later PRs without overcrowding the live screen

## v0.9.2 — Past Reads, first point-in-time chart memory
- [x] Browser-local, one-per-fresh-completed-candle chart observation records
- [x] Preserve eight-factor votes, current 9/20/50/200 EMA values, source and UTC timestamps
- [x] Optional time-validated, verified US contract ID/target and fresh indicative quote context
- [x] Collapsible mobile Past Reads, CSV export, clear-on-device with explicit confirmation
- [x] Prevent demo/stale/future/duplicate chart observations and fabricated outcome/trade metrics
- [ ] Hosted, permissioned cross-device research journal if Chris/Omar explicitly decide it is needed
- [ ] Server-side verified contract settlement ingestion and historical signal comparison
- [ ] Historical quote replay and calibrated probability metrics
- [ ] Confirm UI quality and in-browser storage on Omar's device

## v0.9.3 — verified US settlement evidence on Past Reads
- [x] Read-only official US settlement endpoint, with exact BTC market identity and term validation
- [x] Distinguish verified binary Up/Down, fractional settlement, awaiting settlement, malformed result and unavailable feed
- [x] Explicitly mark check timestamp as local retrieval, not exchange publication time
- [x] Manual, bounded Past Reads result check, separate local verified settlement cache and descriptive direction comparison
- [x] Link known official contract metadata discovered after chart capture with an honest later `linkedAt`; never infer prior quotes
- [x] Export settlement evidence conditionally when market identity, target, time and numeric value match
- [x] Gate preview builds on Node regression suite and keep static/site API routes working
- [ ] Confirm late-arriving actual US settlement result (not just awaiting state) against multiple live archived contracts
- [ ] Complete full historical US metadata and settlement backfill; currently only individually observed and checked markets
- [ ] Verify on Omar's iPhone and investigate GitHub Actions environment failures
- [ ] Obtain point-in-time historical execution quotes before claiming return or strategy edge

## v0.9.4 — Mobile UX consolidation (review branch)
- [x] Remove promotional hero from mobile landing while preserving desktop branding
- [x] Sticky Live / Chart / Past Reads jump navigation on phones
- [x] Single-tap 5m/15m controls, using existing native change-event flow for both data/contract APIs
- [x] Collapse data-mode options without weakening fake/demo warnings
- [x] Remove duplicate Polymarket CTA and repeated primary-card disclaimers
- [x] Preserve one visible verified contract action, SPY browse-only path, stale quotes and no-verified-edge note
- [x] Keep eight factors, Past Reads, settlement verification and 9/20/50/200 LFGI EMAs accessible
- [ ] Confirm actual mobile browser layout, live rollover and installed-app handoff with Omar
- [ ] Complete historical research / validation before predictive probability features

## v0.9.4.1 stress QA hardening
- [x] 63 Node unit tests and 22 Python tests passed in separate sandbox checkout
- [x] Playwright at 320/375/390/768/1280px: no horizontal scrolling or JS errors; switching, navigation and local journal pass
- [x] Seven degraded-feed scenarios: stale/missing/impossible quote, 20 fast toggles, chart outage recovery, missing contract, local history
- [x] Prevent practice mode showing live Polymarket contract CTA
- [x] Reject out-of-range market offer prices at the browser display boundary
- [x] Verify horizon window lengths and market identity before displaying verified contract
- [x] Check live BTC/SPY candle and US contract endpoints; no high-volume third-party load
- [ ] Test live rollover and Polymarket app handoff on Omar's iPhone
- [ ] Resolve GitHub Actions jobs failing without runner/steps
- [ ] Validate full historical archive and genuine settled US outcomes
