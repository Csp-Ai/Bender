# Bender evidence foundation v1

User problem: charts and research results need to communicate what is actually known, when it was observed and what remains unavailable. Governed by [North Star](NORTH_STAR.md).

## Implemented first adapter: chart observations

Existing `GET /api/candles` includes an additive `evidence` object. No additional provider calls, no new tickers, no forecast. Existing fields remain unchanged. Fields: schemaVersion, kind, instrument, intervalMinutes, source, scope, status, retrievedAt, window (first open, last close, sample count, non-adjacent pairs, unaligned pairs, missing continuous slots or null, completeness), limitations. Retrieval time is not exchange publication time. Existing client freshness remains authoritative for current chart display. BTC timestamps permit counting skipped continuous intervals, but this is not proof of archive completeness. SPY overnight/session/holiday gaps are not inferred missing candles; a verified exchange calendar is required first.

## Planned additional adapters

Use separate kinds for verified contract metadata, point-in-time executable quotes, settlement reference/outcome, sports event/market and contextual evidence. Each must identify its own source, scope, observation and retrieval timestamps, validity window and missing evidence. Never treat spot candles, a structural risk score, or simulated data as a verified outcome or probability. Do not flatten venue or market identity. Sports adapter remains pending, not a duplicate engine.

## Historical coverage

The existing hash-verified contract collector remains the canonical tool. A bounded UTC date range now distinguishes absent manifests, partial checkpoints and verified queries with zero matching rows for each venue. Completed queries do not establish full market coverage. Do not report missing dates as zero contracts.

## Acceptance and rollback

Pure adapter tests cover BTC gaps, SPY session gaps, invalid timestamps, unknown sources, and unaligned windows. Existing chart regression suite must pass. Historical fixture checks verify partial and missing date reporting. No new network calls. Roll back by retaining the previous production deployment; no data migration. Real historical collection, venue-specific resolution verification, licensed BRTI and point-in-time quotes, SPY exchange calendar and shared sports adapter remain open.
