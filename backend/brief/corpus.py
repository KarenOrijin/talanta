"""Flatten the Talanta seed into retrieval documents with stable ids."""
from __future__ import annotations

from data.seed_data import (
    COMPLIANCE_DONORS,
    DISB_EVENTS,
    DONORS,
    FUND_OPPS,
    NDC_TARGETS,
    OVERVIEW_KPIS,
    PROJECTS,
    RISK_FLAGS,
    VERIFS,
)

_DOCS: list[dict] | None = None


def known_project_ids() -> set[str]:
    return {p["id"] for p in PROJECTS}


def _risk_project_id(flag: dict) -> str:
    proj = flag.get("proj") or ""
    return proj.split("—")[0].strip()


def _build() -> list[dict]:
    docs: list[dict] = []
    n = len(PROJECTS)
    active = OVERVIEW_KPIS["active_projects"]
    countries = OVERVIEW_KPIS["countries"]
    titles = ", ".join(p["title"] for p in PROJECTS)
    ids = ", ".join(p["id"] for p in PROJECTS)
    docs.append(
        {
            "id": "portfolio:summary",
            "title": "Seed portfolio summary",
            "text": (
                f"The seed portfolio has {n} projects "
                f"({active} active projects in the seed) across {countries} countries. "
                f"Dashboard KPI active_projects={active}. "
                f"Project ids: {ids}. Titles: {titles}. "
                f"Total committed {OVERVIEW_KPIS['total_committed']} "
                f"(illustrative seed figure, not a live ledger)."
            ),
        }
    )
    for p in PROJECTS:
        docs.append(
            {
                "id": f"project:{p['id']}",
                "title": p["title"],
                "text": (
                    f"Project {p['id']} {p['title']} in {p['country']}. "
                    f"Donor {p['donor']}. Sector {p['sector']}. Amount {p['amt']}. "
                    f"Progress {p['prog']}%. Status {p['status']}."
                ),
            }
        )
    for flag in RISK_FLAGS:
        pid = _risk_project_id(flag)
        docs.append(
            {
                "id": f"risk:{pid}",
                "title": f"Risk flag {flag['proj']}",
                "text": (
                    f"{flag['sev']} risk on {flag['proj']}: {flag['issue']}. "
                    f"Suggested action: {flag['action']}."
                ),
            }
        )
    for i, v in enumerate(VERIFS):
        docs.append(
            {
                "id": f"verif:{i}",
                "title": v["title"],
                "text": (
                    f"Verification {v['type']} score {v['score']}: {v['title']}. {v['meta']}."
                ),
            }
        )
    for d in DONORS:
        docs.append(
            {
                "id": f"donor:{d['abbr']}",
                "title": d["n"],
                "text": (
                    f"Donor {d['n']} ({d['abbr']}) seed share {d['pct']}% "
                    f"(v={d['v']} in the same units as the dashboard seed). "
                    f"This is an illustrative seed mix, not a live commitment feed."
                ),
            }
        )
    for event in DISB_EVENTS:
        docs.append(
            {
                "id": f"disb:{event['id']}",
                "title": f"Disbursement {event['proj']}",
                "text": (
                    f"Disbursement {event['amt']} on {event['date']} for "
                    f"{event['proj']} ({event['id']}). Seed timeline event, not a bank API."
                ),
            }
        )
    for i, ndc in enumerate(NDC_TARGETS):
        docs.append(
            {
                "id": f"ndc:{i}",
                "title": f"NDC-style target {ndc['lbl']}",
                "text": (
                    f"NDC-style seed target {ndc['lbl']}: current {ndc['cur']}{ndc['unit']} "
                    f"of {ndc['tgt']}{ndc['unit']} ({ndc['pct']}% of target). Not a UNFCCC feed."
                ),
            }
        )
    for i, opp in enumerate(FUND_OPPS):
        docs.append(
            {
                "id": f"fund:{i}",
                "title": opp["name"],
                "text": (
                    f"Funding opportunity {opp['name']}: {opp['amt']}, "
                    f"deadline {opp['deadline']}, illustrative match {opp['match']}. "
                    f"Seed facility list, not a live donor API."
                ),
            }
        )
    for d in COMPLIANCE_DONORS:
        docs.append(
            {
                "id": f"compliance:{d['name']}",
                "title": d["name"],
                "text": (
                    f"Reporting completeness for donor {d['name']} in the seed is {d['pct']}%. "
                    f"Not a live IATI Registry pull."
                ),
            }
        )
    return docs


def build_docs() -> list[dict]:
    global _DOCS
    if _DOCS is None:
        _DOCS = _build()
    return _DOCS
