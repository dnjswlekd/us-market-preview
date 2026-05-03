# US Market Night Preview - Vibe Coding Spec

> **This is a simplified "taste" version of a professional-grade US market analysis platform.**
> Feed this file to any AI coding tool (Claude Code, Cursor, etc.) and it will build you a working preview dashboard.

---

## What You'll Get

A Next.js + Python dashboard that shows:
1. Real-time US market overview (SPY, QQQ, VIX, bonds, gold, BTC)
2. Fear & Greed gauge
3. Smart Money top picks with scoring
4. Simple ML direction prediction (SPY bullish/bearish)
5. AI market briefing (Perplexity)
6. Sector heatmap

---

## Tech Stack

- **Frontend**: Next.js 14+ (App Router), TypeScript, Tailwind CSS
- **Backend**: Flask (Python 3.11+)
- **Data**: yfinance (free, no API key needed)
- **AI**: Perplexity API (optional, for market briefing)
- **No DB required** - all data stored as JSON files

---

## Project Structure

```
us-market-preview/
�쒋��� backend/
��   �쒋��� app.py                  # Flask server
��   �쒋��� scripts/
��   ��   �쒋��� market_data.py      # Real-time market data fetcher
��   ��   �쒋��� screener.py         # Simple smart money screener
��   ��   �쒋��� predictor.py        # ML direction predictor
��   ��   �붴��� briefing.py         # AI market briefing (optional)
��   �쒋��� output/                 # JSON output files
��   �붴��� requirements.txt
�쒋��� frontend/
��   �쒋��� src/app/
��   ��   �쒋��� layout.tsx
��   ��   �붴��� page.tsx            # Main dashboard (single page)
��   �쒋��� src/components/
��   ��   �쒋��� MarketOverview.tsx
��   ��   �쒋��� FearGreedGauge.tsx
��   ��   �쒋��� TopPicks.tsx
��   ��   �쒋��� Prediction.tsx
��   ��   �쒋��� Briefing.tsx
��   ��   �붴��� SectorHeatmap.tsx
��   �쒋��� package.json
��   �붴��� tailwind.config.ts
�붴��� README.md
```

---

## 1. Backend: Flask API

### `requirements.txt`

```
flask
flask-cors
yfinance
pandas
numpy
scikit-learn
requests
```

### `app.py` - Main Flask Server

```python
from flask import Flask, jsonify
from flask_cors import CORS
import json, os

app = Flask(__name__)
CORS(app)

OUTPUT_DIR = os.path.join(os.path.dirname(__file__), 'output')

def load_json(filename):
    path = os.path.join(OUTPUT_DIR, filename)
    if os.path.exists(path):
        with open(path, 'r', encoding='utf-8') as f:
            return json.load(f)
    return {}

@app.route('/api/market-data')
def market_data():
    return jsonify(load_json('market_data.json'))

@app.route('/api/top-picks')
def top_picks():
    return jsonify(load_json('top_picks.json'))

@app.route('/api/prediction')
def prediction():
    return jsonify(load_json('prediction.json'))

@app.route('/api/briefing')
def briefing():
    return jsonify(load_json('briefing.json'))

@app.route('/api/sector-heatmap')
def sector_heatmap():
    return jsonify(load_json('sector_heatmap.json'))

if __name__ == '__main__':
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    app.run(port=5001, debug=True)
```

---

## 2. Backend Scripts

### `scripts/market_data.py` - Real-Time Market Data

```python
"""
Fetches real-time data for major indices, bonds, currencies, commodities.
Calculates a simple Fear & Greed score from VIX level.
Output: output/market_data.json
"""
import yfinance as yf
import json, os
from datetime import datetime

TICKERS = {
    'indices': {'SPY': 'S&P 500', 'QQQ': 'NASDAQ 100', 'DIA': 'Dow Jones', 'IWM': 'Russell 2000'},
    'volatility': {'^VIX': 'VIX'},
    'bonds': {'^TNX': '10Y Treasury'},
    'currencies': {'DX-Y.NYB': 'Dollar Index', 'USDKRW=X': 'USD/KRW'},
    'commodities': {'GC=F': 'Gold', 'BTC-USD': 'Bitcoin'},
}

def fetch_market_data():
    result = {'timestamp': datetime.now().isoformat()}

    for category, tickers in TICKERS.items():
        result[category] = {}
        for symbol, name in tickers.items():
            try:
                hist = yf.Ticker(symbol).history(period='5d')
                if hist.empty: continue
                current = float(hist['Close'].iloc[-1])
                prev = float(hist['Close'].iloc[-2]) if len(hist) > 1 else current
                result[category][symbol] = {
                    'name': name,
                    'price': round(current, 2),
                    'change': round(((current / prev) - 1) * 100, 2),
                }
            except Exception as e:
                print(f"  Skip {symbol}: {e}")

    # Fear & Greed (simplified: VIX-based)
    vix = result.get('volatility', {}).get('^VIX', {}).get('price', 20)
    if vix <= 12:   score, level = 85, 'Extreme Greed'
    elif vix <= 17: score, level = 70, 'Greed'
    elif vix <= 22: score, level = 50, 'Neutral'
    elif vix <= 30: score, level = 30, 'Fear'
    else:           score, level = 10, 'Extreme Fear'
    result['fear_greed'] = {'score': score, 'level': level, 'vix': round(vix, 1)}

    output_path = os.path.join(os.path.dirname(__file__), '..', 'output', 'market_data.json')
    with open(output_path, 'w', encoding='utf-8') as f:
        json.dump(result, f, ensure_ascii=False, indent=2)
    print(f"Saved market data")

if __name__ == '__main__':
    fetch_market_data()
```

### `scripts/screener.py` - Smart Money Screener

```python
"""
Screens S&P 500 stocks (top 50) using basic factors:
  - RSI momentum
  - Institutional Ownership
  - Revenue Growth
  - Price trend vs moving averages

Scores and ranks top 10.
Output: output/top_picks.json
"""
import yfinance as yf
import pandas as pd
import numpy as np
import json, os
from datetime import datetime

def calc_rsi(prices, period=14):
    delta = prices.diff()
    gain = delta.clip(lower=0).rolling(period).mean()
    loss = (-delta.clip(upper=0)).rolling(period).mean()
    rs = gain / loss.replace(0, np.nan)
    return 100 - (100 / (1 + rs))

def screen_stocks():
    # Get S&P 500 tickers from Wikipedia
    try:
        table = pd.read_html('https://en.wikipedia.org/wiki/List_of_S%26P_500_companies')[0]
        tickers = table['Symbol'].str.replace('.', '-', regex=False).tolist()[:50]
        sectors = dict(zip(table['Symbol'].str.replace('.', '-', regex=False), table['GICS Sector']))
    except:
        tickers = ['AAPL','MSFT','GOOGL','AMZN','NVDA','META','TSLA','JPM','UNH','JNJ',
                    'V','PG','MA','HD','MRK','ABBV','PEP','KO','COST','AVGO','WMT','MCD',
                    'CSCO','ACN','LIN','TMO','ABT','CRM','DHR','NKE','AMD','TXN','NEE',
                    'PM','UNP','RTX','HON','LOW','SPGI','INTU','ISRG','BLK','AMAT','GS',
                    'ELV','MDLZ','ADP','VRTX','REGN','BRK-B']
        sectors = {}

    results = []
    for i, ticker in enumerate(tickers):
        try:
            tk = yf.Ticker(ticker)
            hist = tk.history(period='1y')
            if len(hist) < 60: continue
            info = tk.info
            close = hist['Close']
            price = float(close.iloc[-1])

            # Calculate factor scores (each 0-100)
            rsi = float(calc_rsi(close).iloc[-1])
            inst_pct = info.get('heldPercentInstitutions', 0) or 0
            rev_growth = info.get('revenueGrowth', 0) or 0
            ma50 = float(close.rolling(50).mean().iloc[-1])

            # Simple composite �� �먯꽭�� 媛�以묒튂�� ��踰꾩쟾�먯꽌 �쒓났
            composite = np.mean([
                80 if 40 <= rsi <= 65 else 40,
                min(100, inst_pct * 100),
                min(100, max(0, 50 + rev_growth * 200)),
                85 if price > ma50 else 35,
            ])

            results.append({
                'ticker': ticker, 'name': info.get('shortName', ticker),
                'sector': sectors.get(ticker, info.get('sector', 'Unknown')),
                'price': round(price, 2), 'composite_score': round(composite, 1),
                'rsi': round(rsi, 1),
            })
            if (i + 1) % 10 == 0: print(f"  {i+1}/{len(tickers)}")
        except:
            pass

    results.sort(key=lambda x: x['composite_score'], reverse=True)
    for i, p in enumerate(results[:10]):
        p['rank'] = i + 1
        p['grade'] = 'A' if p['composite_score'] >= 75 else ('B' if p['composite_score'] >= 65 else 'C')
        p['signal'] = 'Strong Buy' if p['grade'] == 'A' else ('Buy' if p['grade'] == 'B' else 'Hold')

    output_path = os.path.join(os.path.dirname(__file__), '..', 'output', 'top_picks.json')
    with open(output_path, 'w', encoding='utf-8') as f:
        json.dump({'timestamp': datetime.now().isoformat(), 'top_picks': results[:10]}, f, indent=2)
    print(f"Top 10 saved")

if __name__ == '__main__':
    screen_stocks()
```

### `scripts/predictor.py` - ML Direction Predictor

```python
"""
Predicts SPY 5-day direction using GradientBoosting.
Uses basic technical features (RSI, MACD, volume, VIX).
Output: output/prediction.json
"""
import yfinance as yf
import pandas as pd
import numpy as np
from sklearn.ensemble import GradientBoostingClassifier
import json, os
from datetime import datetime

def predict_direction():
    spy = yf.Ticker('SPY').history(period='2y')
    vix = yf.Ticker('^VIX').history(period='2y')

    df = pd.DataFrame({'close': spy['Close'], 'volume': spy['Volume']})
    df['vix'] = vix['Close'].reindex(spy.index, method='ffill')

    # Basic technical features
    delta = df['close'].diff()
    gain = delta.clip(lower=0).rolling(14).mean()
    loss = (-delta.clip(upper=0)).rolling(14).mean()
    df['rsi'] = 100 - (100 / (1 + gain / loss.replace(0, np.nan)))
    ema12 = df['close'].ewm(span=12).mean()
    ema26 = df['close'].ewm(span=26).mean()
    df['macd_hist'] = (ema12 - ema26) - (ema12 - ema26).ewm(span=9).mean()
    df['ret_5d'] = df['close'].pct_change(5) * 100
    df['vol_ratio'] = df['volume'] / df['volume'].rolling(20).mean()
    df['target'] = (df['close'].shift(-5) > df['close']).astype(int)

    features = ['rsi', 'macd_hist', 'ret_5d', 'vol_ratio', 'vix']
    df = df.dropna()

    X_train, X_pred = df[features].iloc[:-30], df[features].iloc[-1:]
    model = GradientBoostingClassifier(n_estimators=100, max_depth=3, random_state=42)
    model.fit(X_train, df['target'].iloc[:-30])

    prob = round(float(model.predict_proba(X_pred)[0][1]) * 100, 1)

    result = {
        'timestamp': datetime.now().isoformat(),
        'spy': {
            'bullish_probability': prob,
            'direction': 'Bullish' if prob >= 55 else ('Bearish' if prob <= 45 else 'Neutral'),
        }
    }
    output_path = os.path.join(os.path.dirname(__file__), '..', 'output', 'prediction.json')
    with open(output_path, 'w') as f:
        json.dump(result, f, indent=2)
    print(f"Prediction: {prob}% Bullish")

if __name__ == '__main__':
    predict_direction()
```

### `scripts/briefing.py` - AI Market Briefing (Optional)

```python
"""
Generates AI market briefing using Perplexity API.
Requires: PERPLEXITY_API_KEY env var. Falls back to template without it.
Output: output/briefing.json
"""
import os, json, requests
from datetime import datetime

def generate_briefing():
    api_key = os.environ.get('PERPLEXITY_API_KEY', '')
    output_dir = os.path.join(os.path.dirname(__file__), '..', 'output')
    market = {}
    market_path = os.path.join(output_dir, 'market_data.json')
    if os.path.exists(market_path):
        with open(market_path, 'r') as f: market = json.load(f)

    spy = market.get('indices', {}).get('SPY', {})
    vix = market.get('volatility', {}).get('^VIX', {})

    if api_key:
        prompt = f"[Search: US stock market today S&P 500 Fed] SPY: {spy.get('price','N/A')} ({spy.get('change',0):+.2f}%), VIX: {vix.get('price','N/A')}. �ㅻ뒛 誘멸뎅 二쇱떇�쒖옣�� 媛꾧껐�섍쾶 遺꾩꽍�댁＜�몄슂. �듭떖�붿빟, �쒖옣 �숈씤, 由ъ뒪��, �꾨왂 �ы븿."
        try:
            resp = requests.post('https://api.perplexity.ai/chat/completions',
                headers={'Authorization': f'Bearer {api_key}', 'Content-Type': 'application/json'},
                json={'model': 'sonar', 'messages': [
                    {'role': 'system', 'content': 'You are a Wall Street analyst. Respond in Korean.'},
                    {'role': 'user', 'content': prompt}],
                    'temperature': 0.2, 'max_tokens': 2000, 'return_citations': True,
                    'search_recency_filter': 'week',
                    'search_domain_filter': ['reuters.com','bloomberg.com','cnbc.com','wsj.com']},
                timeout=60)
            data = resp.json()
            content = data.get('choices',[{}])[0].get('message',{}).get('content','')
            citations = data.get('citations',[])
        except Exception as e:
            content, citations = f"Error: {e}", []
    else:
        content = f"# Market Briefing\nSPY: {spy.get('price','N/A')} ({spy.get('change',0):+.2f}%)\nVIX: {vix.get('price','N/A')}\n\n`export PERPLEXITY_API_KEY=...` �ㅼ젙 �� AI 遺꾩꽍 �쒖꽦��"
        citations = []

    with open(os.path.join(output_dir, 'briefing.json'), 'w') as f:
        json.dump({'timestamp': datetime.now().isoformat(), 'content': content, 'citations': citations}, f, indent=2)

if __name__ == '__main__':
    generate_briefing()
```

---

## 3. Frontend: Next.js Dashboard

### Design System (Dark Theme)

```
Background:     #0a0a0a (page), #1c1c1e (cards)
Card border:    border-white/10
Text:           text-white (primary), text-gray-400 (secondary)
Positive:       text-emerald-400, bg-emerald-500/10
Negative:       text-red-400, bg-red-500/10
Accent:         text-blue-400, text-amber-400
Cards:          rounded-2xl, Badges: rounded-full
```

### `page.tsx` - Single Page Dashboard

```tsx
export default function Dashboard() {
    return (
        <div className="min-h-screen bg-[#0a0a0a] text-white p-6 space-y-6">
            <Header />
            <MarketOverview />
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <FearGreedGauge />
                <Prediction />
                <SectorHeatmap />
            </div>
            <TopPicks />
            <Briefing />
        </div>
    );
}
```

### Component Specs

| Component | Description | Data Source |
|-----------|-------------|------------|
| `MarketOverview` | 2x5 index cards with price, change%, colored arrow | `/api/market-data` |
| `FearGreedGauge` | Semicircle gauge (red�뭛reen), animated needle, score | `/api/market-data` �� fear_greed |
| `TopPicks` | Table: Rank, Ticker, Sector, Score, RSI, Signal, Grade badge | `/api/top-picks` |
| `Prediction` | Circle progress with bullish %, direction label | `/api/prediction` |
| `SectorHeatmap` | Grid tiles colored by daily performance | `/api/sector-heatmap` |
| `Briefing` | ReactMarkdown + remark-gfm, citations at bottom | `/api/briefing` |

---

## 4. How to Run

```bash
# Backend
cd backend && pip install -r requirements.txt
python scripts/market_data.py && python scripts/screener.py && python scripts/predictor.py
python app.py  # starts on :5001

# Frontend
cd frontend && npm install && npm run dev  # opens on :3000
```

---

## 5. Preview vs Full Version

| | Preview | Full |
|---|---|---|
| Stocks | 50媛� | S&P 500 + NASDAQ 100 |
| Scoring | 4 factors | 8+ factors |
| ML | Basic | Ensemble + walk-forward |
| Risk | None | VaR/CVaR/Drawdowns |
| Pages | 1 page | 12+ pages |
| AI | Single call | Multi-source + quant synthesis |

---

*Built with yfinance + Next.js + Flask. No paid data needed.*
*For educational purposes only. Not investment advice.*