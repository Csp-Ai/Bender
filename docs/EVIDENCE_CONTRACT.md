# Bender evidence foundation v1

User problem: charts and research results need to communicate what is actually known, when it was observed and what remains unavailable. Governed by [North Star](NORTH_STAR.md).

## Implemented first adapter: chart observations

Existing `GET /api/candles` includes an additive `evidence` object. No additional provider calls, no new tickers, no forecast. Existing fields remain unchanged. Fields: schemaVersion, kind, instrument, intervalMinutes, source, scope, status, retrievedAt, window (first open, last close, sample count, non-adjacent pairs, unaligned pairs, missing continuous slots or null, completeness), limitations. Retrieval time is not exchange publication time. Existing client freshness remains authoritative for current chart display. BTC timestamps permit counting skipped continuous intervals, but this is not proof of archive completeness. SPY overnight/session/holiday gaps are not inferred missing candles; a verified exchange calendar is required first.

## Planned additional adapters

Use separate kinds for verified contract metadata, point-in-time executable quotes, settlement reference/outcome, sports event/market and contextual evidence. Each must identify its own source, scope, observation and retrieval timestamps, validity window and missing evidence. Never treat spot candles, a structural risk score, or simulated data as a verified outcome or probability. Do not flatten venue or market identity. Sports schedule, extraction and ticket-context adapters are implemented below; verified market terms, settlement and other context types remain pending.

## Historical coverage

The existing hash-verified contract collector remains the canonical tool. A bounded UTC date range now distinguishes absent manifests, partial checkpoints and verified queries with zero matching rows for each venue. Completed queries do not establish full market coverage. Do not report missing dates as zero contracts.

## Acceptance and rollback

Pure adapter tests cover BTC gaps, SPY session gaps, invalid timestamps, unknown sources, and unaligned windows. Existing chart regression suite must pass. Historical fixture checks verify partial and missing date reporting. No new network calls. Roll back by retaining the previous production deployment; no data migration. Real historical collection, venue-specific resolution verification, licensed BRTI and point-in-time quotes, SPY exchange calendar and additional verified sports evidence types remain open.

## Sports evidence adapters (December 3, 2026)

ResearchBets commit `547382353b1162f3697fcf5dc635636581c49b87` adds schemaVersion 1 envelopes to `/api/sports/slate`, `/api/slips/parseText` and `/api/run/ticket-evidence` within the mounted sports zone. Provider listings are observations, not scores or outcomes; a zero listing is distinct from an unavailable listing. Extraction is always unreviewed. Ticket context retains unavailable per-leg observations, rejects future retrieval timestamps for evidence labels, marks stale injury reports, and does not infer confirmation. Existing payloads remain compatible. No additional provider calls or raw provider URLs in the envelope. This does not create a unified AI or verified sportsbook terms. Typecheck and 784/784 tests passed on Node 24. Mounted deployment `dpl_9Buj5LA5KNQGVL6NkPnpsJ7adfug` READY and same-origin live schedule verified. POST endpoints tested in code, not independently exercised through the live browser. Prior mounted deployment `dpl_8GqHTmWostmaviCeRGwYVGUGYDGP` retained for rollback.
