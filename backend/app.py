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
