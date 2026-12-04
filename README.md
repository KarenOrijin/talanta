# Talanta

Climate finance intelligence for African markets.

[![CI](https://github.com/KarenOrijin/talanta/actions/workflows/deploy.yml/badge.svg)](https://github.com/KarenOrijin/talanta/actions/workflows/deploy.yml)
[Live demo](https://talanta-lovat.vercel.app) · [API docs (local)](http://localhost:8000/docs)

Talanta is a full-stack MVP: a role-based dashboard so governments, donors, NGOs, and investors can inspect climate-finance commitments, disbursements, MRV status, risk, and IATI-style reporting in one place.

This is a **working product shape**, not a production ledger. Portfolio KPIs in the UI are modelled at African climate-finance scale; the API serves a curated seed dataset (10 detailed projects, plus overview / flow / verification records). That is intentional — the point of the repo is architecture, UX, and a tested API, not scraped live IATI.

Built at [Orijin](https://orijin.io).

## What you can do in the demo

| View | What it shows |
| --- | --- |
| Overview | Committed vs disbursed capital, CO₂, beneficiaries, activity feed |
| Finance flows | Donor mix, instruments (grant / loan / guarantee), disbursement timeline |
| Projects | Filterable project list with sector, status, and progress |
| Verification | MRV-style records (designed for satellite + model-assisted checks) |
| Risk | Physical, transition, and execution flags |
| Impact | Outcomes vs NDC-style targets |
| Reporting | IATI / GCF / OECD-DAC shaped export surfaces |
| Compliance | Donor reporting completeness |
| Funding access | Matched facilities and a blended-finance stack sketch |

Switch role in the sidebar: Government, Donor/DFI, NGO/Implementer, Private Investor.

## Stack

- **Frontend:** React 18, Vite 5, CSS custom properties (no UI kit)
- **Backend:** FastAPI, Uvicorn, Python 3.11, in-memory seed data
- **CI:** GitHub Actions — `vite build` + `pytest` on every push to `main`
- **Host:** Vercel (`frontend/`)

## Layout

```
frontend/     React app (panels, design system, role switcher)
backend/      FastAPI app
  main.py     CORS, routers, health
  data/       Seed dataset
  routers/    One module per domain (overview, projects, flows, …)
  tests/      18 API tests — every endpoint
```

Other folders in this repo (`pefa-cathedral/`, `outreach/`, `coach-leads/`) are separate side projects. They are not part of the Talanta product.

## Local development

Needs Node 18+ and Python 3.11+.

```bash
# API  — http://localhost:8000  (Swagger at /docs)
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload

# UI   — http://localhost:5173  (Vite proxies /api → :8000)
cd frontend
npm install
npm run dev

# tests
cd backend && pytest tests/ -v
```

## API

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/health` | Liveness |
| GET | `/api/overview/kpis` | Portfolio KPIs |
| GET | `/api/overview/feed` | Activity feed |
| GET | `/api/overview/sectors` | Finance by sector |
| GET | `/api/overview/countries` | Geographic mix |
| GET | `/api/projects` | Seed projects (`?filter=` by sector or title) |
| GET | `/api/flows/donors` | Donor portfolio |
| GET | `/api/flows/disbursements` | Disbursement timeline |
| GET | `/api/verification/list` | MRV records |
| GET | `/api/risk/flags` | Risk flags |
| GET | `/api/impact/ndc` | NDC-style targets |
| GET | `/api/impact/sectors` | Impact by sector |
| GET | `/api/compliance/donors` | Reporting completeness |
| GET | `/api/access/opportunities` | Funding matches |

## Design

Tokens live in `frontend/src/index.css`. Primary: `--green #1D9E75`, ink `--ink #0E1B14`, surface `--surface #F7FAF8`.

## License

MIT © Orijin
