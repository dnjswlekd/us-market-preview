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
        prompt = f"[Search: US stock market today S&P 500 Fed] SPY: {spy.get('price','N/A')} ({spy.get('change',0):+.2f}%), VIX: {vix.get('price','N/A')}. 오늘 미국 주식시장을 간결하게 분석해주세요. 핵심요약, 시장 동인, 리스크, 전략 포함."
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
        content = f"# Market Briefing\nSPY: {spy.get('price','N/A')} ({spy.get('change',0):+.2f}%)\nVIX: {vix.get('price','N/A')}\n\n`export PERPLEXITY_API_KEY=...` 설정 시 AI 분석 활성화"
        citations = []

    with open(os.path.join(output_dir, 'briefing.json'), 'w') as f:
        json.dump({'timestamp': datetime.now().isoformat(), 'content': content, 'citations': citations}, f, indent=2)

if __name__ == '__main__':
    generate_briefing()
