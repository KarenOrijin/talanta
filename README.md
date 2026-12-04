# Talanta

Climate finance intelligence MVP for African markets.

[![CI](https://github.com/KarenOrijin/talanta/actions/workflows/deploy.yml/badge.svg)](https://github.com/KarenOrijin/talanta/actions/workflows/deploy.yml)
[Live demo](https://talanta-lovat.vercel.app)

A React + FastAPI dashboard so governments, donors, NGOs, and investors can inspect climate-finance commitments, disbursements, MRV-style claims, risk flags, and IATI-shaped reporting — in one UI.

Built at [Orijin](https://orijin.io).

## What is actually in the code

Reviewers asked this. Direct answers:

| Question | Honest answer |
| --- | --- |
| **AI / LLM?** | **No.** There is no OpenAI, Anthropic, LangChain, or local model call. Verification copy describes *product direction* (satellite + model-assisted review). The records come from seed data. |
| **Database?** | **No SQL database.** Data is Python lists in `backend/data/seed_data.py`, mirrored in `frontend/src/data.js`. 10 project rows, 8 countries. Headline dollar KPIs (`$4.82B`) are illustrative. |
| **API integrations?** | **First-party REST only.** FastAPI exposes 15 GET endpoints (overview, projects with `?filter=`, flows, verification, risk, impact, compliance, funding). The React app calls them via `frontend/src/api.js` and **falls back to the local seed** if the API is down (the Vercel demo is frontend-only). **No IATI, Sentinel, GCF, or other third-party APIs.** |

That is the whole integration surface. CI still runs `vite build` and 17 pytest tests on every push.

## Stack

- **Frontend:** React 18, Vite 5, CSS custom properties (no UI kit)
- **Backend:** FastAPI, Uvicorn, Python 3.11, in-memory seed data
- **CI:** GitHub Actions — `vite build` + `pytest` on every push to `main`
- **Host:** Vercel (`frontend/`)

## Layout

```
frontend/     React app (panels, design system, role switcher)
  src/api.js  FastAPI client with seed fallback
backend/      FastAPI app
  main.py     CORS, routers, health
  data/       Seed dataset (seed_data.py)
  routers/    One module per domain (overview, projects, flows, …)
  tests/      17 API tests — every endpoint
```

Other folders in this repo (`shamba-brief/`, `pefa-cathedral/`, `outreach/`, `coach-leads/`) are separate side projects. They are not part of the Talanta product. `shamba-brief/` is a grounded field-note extractor (SQLite + evals, optional OpenAI).

## Local development

Needs Node 18+ and Python 3.11+.

```bash
# API  — http://localhost:8000  (Swagger at /docs)
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload

# UI   — http://localhost:5173  (Vite proxies /api and /health → :8000)
cd frontend
npm install
npm run dev

# tests
cd backend && pytest tests/ -v
```

When FastAPI is running, the topbar shows **API connected** and the footer shows **FastAPI connected**. If the API is down (including the Vercel-only demo), the UI keeps working from `frontend/src/data.js` and shows **Seed data** / **Local seed data**.

## API

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/health` | Liveness — not a third-party check |
| GET | `/api/overview/kpis` | Illustrative portfolio KPIs (10 projects, 8 countries) |
| GET | `/api/overview/feed` | Seed activity feed |
| GET | `/api/overview/sectors` | Finance by sector (seed) |
| GET | `/api/overview/countries` | Geographic mix (8 countries) |
| GET | `/api/projects` | Seed projects (`?filter=` by sector or title) |
| GET | `/api/flows/donors` | Donor portfolio (seed) |
| GET | `/api/flows/disbursements` | Disbursement timeline (seed) |
| GET | `/api/verification/list` | MRV-style seed records — no LLM / satellite |
| GET | `/api/risk/flags` | Seed risk flags |
| GET | `/api/impact/ndc` | NDC-style targets — not UNFCCC |
| GET | `/api/impact/sectors` | Impact by sector (seed) |
| GET | `/api/compliance/donors` | Reporting completeness — not IATI Registry |
| GET | `/api/access/opportunities` | Seed facilities; match scores illustrative |

No IATI, Sentinel, GCF, OpenAI, or other third-party APIs.

## License

MIT © Orijin
