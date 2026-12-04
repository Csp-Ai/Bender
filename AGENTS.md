# Bender contributor / AI agent instructions

Read [docs/NORTH_STAR.md](docs/NORTH_STAR.md) FIRST, then [docs/SPRINT_V20_UNIFIED_INTELLIGENCE.md](docs/SPRINT_V20_UNIFIED_INTELLIGENCE.md), README.md, docs/PRODUCT.md and docs/ROADMAP.md before changes. Bender is the parent, a **read-only decision intelligence platform** with BTC, SPY and ResearchBets as peer capabilities. The North Star is authoritative for product scope; update the sprint ledger after every change. Preserve the previous release and test all affected workspaces. Do not let a single vertical replace the parent product.

- All signals must be computed from timestamped, valid, *completed* candles. State feed provenance and warnings.
- Never claim an 8-rule score is a win probability, forecast accuracy, profitability proof or investment recommendation.
- Never fabricate quotes, backtest results, accuracy or market data.
- Never add auto-execution, brokerage orders, wallets, or credentials without explicit product-owner authorization and separate risk/security review.
- Preserve a deterministic demo mode, with prominent SIMULATED labels.
- Any new indicator must include description and tests covering boundaries and invalid input.
- API keys belong in environment variables, not committed files or log output.
- Prefer small reviewable PRs. Run `python -m unittest discover -s tests -v` before merges.

- For historical research, keep International and US separate, retain immutable raw payload hashes, reject naive timestamps and future-data leakage, and never assume quote history or outcomes from closed status.
- Treat GitHub Actions failures with no step logs as a release blocker; do not silently claim tests passed.

- Keep root navigation neutral and test all three entry points. ResearchBets is mounted under /research-bets, not a root redirect. No feature work that violates the product constitution.
- Run `cd site && npm test` and the browser QA for navigation/market changes, plus affected ResearchBets checks. Never claim complete release validation when only HTTP routes or static assets were verified.
