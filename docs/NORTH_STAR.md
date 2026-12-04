# Bender North Star | Product constitution

Approved direction: December 3, 2026. Owners: Chris × Omar.

**Bender transforms complex, fragmented information into actionable, evidence-backed intelligence that people can understand.**

Observe → Understand → Research → Analyze → Discuss → Learn.

## Product boundaries

Bender is the parent product. Bitcoin (BTC), SPY and ResearchBets are three peer research capabilities. ResearchBets is not the Bender homepage, a separate user journey, or a reason to deprioritize market intelligence. The root is a neutral Bender dashboard. Each capability has an obvious path back Home and to the other capabilities. The sports experience remains same-origin under /research-bets; its underlying repository remains the canonical sports engine. Do not duplicate engines.

BTC and SPY remain the only market instruments in scope. Preserve 5m/15m completed-candle views, EMA 9 green / 20 yellow / 50 orange / 200 red, eight-factor quick reads, source provenance, spot versus settlement distinction, practice-mode isolation and Past Reads. Preserve existing contract and quote endpoints. No chart interval implies a contract or a win probability.

ResearchBets: screenshot first, compact editable selections, one explicit ticket confirmation, accurate terms, source-backed research and clearly identified gaps. Do not force lengthy manual entry, invent matches, odds, scores, stats, injuries or results, or present structural scores as probabilities. Original screenshots remain local by default; any external vision processing requires explicit opt-in, redaction guidance and a configured server-side provider. No automatic submission or wager execution.

## Product decisions

- Prioritize correctness, reliability, mobile clarity and completion over novelty.
- Ask whether each change serves the North Star, preserves all three capabilities and removes user friction. If not, defer or reject.
- Build shared evidence contracts and research abstractions only after validating each specialized engine. Never fabricate an AI response, model confidence or live data. Distinguish observed, provider verified, inferred, simulated, stale and unavailable.
- On-demand retrieval and bounded caching are preferred to unnecessary polling. Preserve freshness and rate limits; do not compromise the market chart's existing refresh behavior.
- One parent identity, one public URL, one clear release baseline. Do not ship a new feature simply because a preview builds. Do not redirect users outside Bender except explicit, labeled external source links.
- No orders, wallet/custody, automated wagers, invented profitability or uncalibrated forecasts. No credentials in commits or logs.
- Phone-first. Optimize for the real Chris/Omar user journey, not just endpoint status.
- Avoid feature creep, parallel duplicate implementations, unreviewed merges, architecture rewrites without a demonstrated need and hidden cost increases.

## Change and release checklist

Every PR names the user problem, affected capability, evidence, acceptance tests, regression risks and rollback. Update this file only with explicit product-owner direction. Update the sprint ledger with factual status and exact commit/deployment/test evidence; keep pending work visibly pending. Never mark a gate passed from an old test run or a GET-only smoke check.

Release gates: Node/Python tests, sports checks on affected commits, mobile/desktop interactions, real-image OCR-to-review-to-X-Ray, source freshness and degraded-feed checks, navigation across all three capabilities, security/privacy and rollback. GitHub Actions runner failures must be resolved or documented with equivalent owner-approved validation; no blanket merge of draft stacks. Preserve known-good deployment identifiers before promotion.
