# Bender | Decision Intelligence

Built by Chris × Omar. **Bender transforms complex, fragmented information into actionable, evidence-backed intelligence that people can understand.**

**Website:** https://bender-one-nu.vercel.app/

Bender is the parent platform: Bitcoin and SPY market intelligence, plus ResearchBets sports research. Three peer capabilities, one public domain. Read the [North Star](docs/NORTH_STAR.md) and [active v2.0 sprint ledger](docs/SPRINT_V20_UNIFIED_INTELLIGENCE.md) first.

## Architecture
- `site/index.html`: neutral parent dashboard.
- `site/markets.html`: existing BTC/SPY chart workspace, 5m/15m completed candles, eight-factor alignment and Polymarket US BTC contract research.
- `/research-bets`: same-origin mount of the canonical [ResearchBets repository](https://github.com/Csp-Ai/ResearchBets), not a redirect or duplicate engine.
- `research/`: historical research, archive integrity and evaluation utilities. `app.py` and `bender/`: independent legacy Python chart prototype.

BTC uses Kraken candles; SPY uses Yahoo Finance public chart data with optional Alpaca IEX fallback. SPY data can be delayed or market-closed. Official BRTI requires licensed access; spot is not the settlement reference. Chart scores are not probabilities or verified forecasts. No orders, automated wagers, or demonstrated profitable edge.

## Development
```bash
cd site && npm test
# from repository root:
python -m unittest discover -s tests -v
```

See [Website setup](site/README.md), [Product brief](docs/PRODUCT.md), [Roadmap](docs/ROADMAP.md), [Historical audit](docs/HISTORICAL_DATA_AUDIT.md) and [CI runner diagnosis](docs/CI_RUNNER_DIAGNOSIS.md). Production can be ahead of main; the sprint ledger tracks the release baseline and unfinished gates. Do not treat deployment success as proof of full end-to-end correctness.
