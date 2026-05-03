# US Market Preview

A Next.js + Flask preview dashboard for US market analysis. Built from the spec in `US_MARKET_PREVIEW.md`.

## Features
- Real-time market overview (SPY, QQQ, VIX, bonds, gold, BTC) via yfinance
- Fear & Greed semicircle gauge (VIX-based)
- Smart Money screener: top 10 from S&P 500 with composite score
- ML 5-day SPY direction (GradientBoostingClassifier)
- AI market briefing (Perplexity API, optional)
- Sector heatmap placeholder
- Dark theme dashboard (Next.js 14 App Router + Tailwind)

## Stack
- **Frontend**: Next.js 14, TypeScript, Tailwind CSS, react-markdown
- **Backend**: Flask, yfinance, pandas, scikit-learn
- **Storage**: JSON files (no DB)

## Run

```bash
# Backend
cd backend
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/python scripts/market_data.py
.venv/bin/python scripts/screener.py    # ~1 min, scans 50 tickers
.venv/bin/python scripts/predictor.py
.venv/bin/python scripts/briefing.py
.venv/bin/python app.py                 # serves on :5001

# Frontend (new shell)
cd frontend
npm install
npm run dev                             # opens on :3000
```

Optional: `export PERPLEXITY_API_KEY=...` before running `briefing.py` for AI-generated market analysis.

## Notes
For educational purposes only. Not investment advice.
