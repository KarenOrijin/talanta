# Shamba Brief

Grounded AI for coffee field notes.

Paste a field-officer note. Extract **farmer, crop, plot, GPS only if they appear in the text**. Missing facts stay empty. That is the point of the repo.

Built at [Orijin](https://orijin.io) for Kenyan coffee supply chains (EUDR-style traceability). No invented farmers, no invented coordinates.

[![CI](https://github.com/KarenOrijin/shamba-brief/actions/workflows/ci.yml/badge.svg)](https://github.com/KarenOrijin/shamba-brief/actions/workflows/ci.yml)

## What this is

A small FastAPI app plus a **gold-set eval**.

| Layer | What it does |
| --- | --- |
| Rule extractor | Deterministic patterns. Default path. No network. |
| Optional OpenAI | If `OPENAI_API_KEY` is set, the model proposes fields, then a **grounding filter** drops anything not attested in the source text. |
| SQLite | Stores raw note + extracted fields. Not a production warehouse. |
| Evals | `evals/gold.json` — pytest fails if a missing fact is filled in. |

## What this is not

- Not a live EUDR filing system
- Not a satellite or GPS logger
- Not an LLM wrapper that “just works” without a key — OpenAI is **optional**
- The Vercel/GitHub Pages story does not apply; run it locally

## Extracted schema

```json
{
  "farmer_name": "Jane Wanjiku | null",
  "crop": "coffee | null",
  "plot_id": "P-14 | null",
  "gps": "-0.4218, 36.9472 | null"
}
```

If the note never names a farmer, `farmer_name` is `null`. The gold set includes a weather-only note that must extract nothing.

## Quick start

Python 3.11+.

```bash
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
pytest -v
uvicorn app.main:app --reload
# http://localhost:8000        paste a note
# http://localhost:8000/docs   OpenAPI
```

Optional LLM path:

```bash
export OPENAI_API_KEY=sk-...
# POST /extract  {"text": "...", "use_llm": true}
```

Without a key, `use_llm: true` still returns the rule extractor. Tests never call OpenAI.

## API

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/health` | Liveness |
| GET | `/` | Paste-a-note UI |
| POST | `/extract` | `{text, use_llm?}` → fields + `extractor` (`rules` or `openai+grounded`) |
| GET | `/notes` | Rows in SQLite |
| POST | `/notes` | Extract and persist |

## Evals

`evals/gold.json` is the contract:

1. Full note → all four fields
2. Farmer + crop, no GPS → `gps` is null
3. Weather-only → everything null
4. Crop + GPS, farmer off-site → `farmer_name` is null
5. “coffee-colored soil” → crop stays null (do not guess)

`tests/test_grounding.py` feeds a fake LLM payload that invents a farmer; the grounding filter must wipe it.

## Layout

```
app/
  extract.py    rules + optional OpenAI + grounding
  db.py         SQLite
  main.py       FastAPI
evals/gold.json pytest fixtures
tests/          extract, grounding, api, db
```

## License

MIT © Orijin
