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
| **AI / LLM?** | **Yes, bounded.** The **Brief** panel (and the floating Brief bot) does lexical retrieval + extractive answers over the 10 seed projects (always, no network). Optional `OPENAI_API_KEY` enables `openai+grounded` Chat Completions via httpx; the model may only cite retrieved chunk ids, and invented project IDs / dollar amounts are refused or stripped. Tests patch the OpenAI client and never call the network. No LangChain, no Anthropic, no local model. |
| **Database?** | **No warehouse SQL for the dashboard seed.** Portfolio rows are Python lists in `backend/data/seed_data.py`, mirrored in `frontend/src/data.js`. 10 project rows, 8 countries. Headline dollar KPIs (`$4.82B`) are illustrative. SQLite (`backend/brief_log.db`, gitignored) is only an optional Brief Q&A log and must not fail the request if the disk is read-only. |
| **API integrations?** | **First-party REST + optional OpenAI.** FastAPI exposes the original GET endpoints plus Brief (`GET /api/brief/status`, `POST /api/brief/ask`). The React app calls them via `frontend/src/api.js` and **falls back to the local seed** if the API is down (the Vercel demo is frontend-only). **No IATI, Sentinel, GCF, or other live third-party APIs.** |

That is the whole integration surface. CI still runs `vite build` and pytest on every push.

The dashboard is interactive: search, CSV export, session-only action queues, and a global Brief bot on every screen (plus a full Brief panel). All of it still runs on seed data. Queued actions (risk, reporting, funding apply) stay in this browser session and are not sent to live donor systems, GCF, AfDB, or the IATI Registry.

## Stack

- **Frontend:** React 18, Vite 5, CSS custom properties (no UI kit)
- **Backend:** FastAPI, Uvicorn, Python 3.11, in-memory seed data, optional OpenAI, optional SQLite Brief log
- **CI:** GitHub Actions — `vite build` + `pytest` on every push to `main`
- **Host:** Vercel (`frontend/`)

## Layout

```
frontend/     React app (panels, design system, role switcher)
  src/api.js  FastAPI client with seed fallback (Brief POST + local retrieve)
  src/briefLocal.js  Offline extractive Brief over data.js
backend/      FastAPI app
  main.py     CORS, routers, health
  brief/      Retrieval, grounding, optional OpenAI, tools
  data/       Seed dataset (seed_data.py)
  routers/    One module per domain (overview, projects, flows, brief, …)
  tests/      API tests — every GET plus Brief
```

Other folders in this repo (`shamba-brief/`, `pefa-cathedral/`, `outreach/`, `coach-leads/`) are separate side projects. They are not part of the Talanta product. `shamba-brief/` is a grounded field-note extractor (SQLite + evals, optional OpenAI).

## Local development

Needs Node 18+ and Python 3.11+.

```bash
# API  — http://localhost:8000  (Swagger at /docs)
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
# optional — Brief still answers extractively without this
export OPENAI_API_KEY=sk-...
uvicorn main:app --reload

# UI   — http://localhost:5173  (Vite proxies /api and /health → :8000)
cd frontend
npm install
npm run dev

# tests  (never call OpenAI)
cd backend && pytest tests/ -v
```

When FastAPI is running, the topbar shows **API connected** and the footer shows **FastAPI connected**. If the API is down (including the Vercel-only demo), the UI keeps working from `frontend/src/data.js` and shows **Seed data** / **Local seed data**. Brief then uses `briefLocal.js` (`local-seed` mode).

## API

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/health` | Liveness — `{status, brief_docs, llm_configured}`; not a third-party check |
| GET | `/api/overview/kpis` | Illustrative portfolio KPIs (10 projects, 8 countries) |
| GET | `/api/overview/feed` | Seed activity feed |
| GET | `/api/overview/sectors` | Finance by sector (seed) |
| GET | `/api/overview/countries` | Geographic mix (8 countries) |
| GET | `/api/projects` | Seed projects (`?filter=` by sector or title) |
| GET | `/api/flows/donors` | Donor portfolio (seed) |
| GET | `/api/flows/disbursements` | Disbursement timeline (seed) |
| GET | `/api/verification/list` | MRV-style seed records — no satellite |
| GET | `/api/risk/flags` | Seed risk flags |
| GET | `/api/impact/ndc` | NDC-style targets — not UNFCCC |
| GET | `/api/impact/sectors` | Impact by sector (seed) |
| GET | `/api/compliance/donors` | Reporting completeness — not IATI Registry |
| GET | `/api/access/opportunities` | Seed facilities; match scores illustrative |
| GET | `/api/brief/status` | `{llm_configured, docs}` — docs is the retrieval corpus size |
| POST | `/api/brief/ask` | Body `{question, use_llm?, use_tools?}`. Returns `{answer, citation_ids, refused, mode, chunks}`. `mode` is `extractive`, `openai+grounded`, `tools+grounded`, or `local-seed` in the browser fallback. Missing key → extractive. |

No IATI, Sentinel, GCF, or other live third-party APIs. OpenAI is optional and unused unless `OPENAI_API_KEY` is set.

## License

MIT © Orijin
