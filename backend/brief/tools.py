"""Tool schemas and runners over the seed lists. No network."""
from __future__ import annotations

from data.seed_data import PROJECTS, RISK_FLAGS

TOOLS = [
    {
        "type": "function",
        "function": {
            "name": "lookup_project",
            "description": "Look up one seed project by id (for example GCF/FP/201).",
            "parameters": {
                "type": "object",
                "properties": {
                    "id": {
                        "type": "string",
                        "description": "Project id such as GCF/FP/201",
                    }
                },
                "required": ["id"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "list_high_risks",
            "description": "List HIGH severity risk flags from the seed.",
            "parameters": {"type": "object", "properties": {}},
        },
    },
    {
        "type": "function",
        "function": {
            "name": "search_projects",
            "description": "Search seed projects by title, country, sector, donor, or id.",
            "parameters": {
                "type": "object",
                "properties": {
                    "query": {
                        "type": "string",
                        "description": "Free-text query over the seed projects",
                    }
                },
                "required": ["query"],
            },
        },
    },
]


def lookup_project(project_id: str) -> dict:
    pid = (project_id or "").strip()
    for project in PROJECTS:
        if project["id"] == pid:
            return dict(project)
    raise ValueError(f"Unknown project id: {pid}")


def list_high_risks() -> list[dict]:
    return [dict(flag) for flag in RISK_FLAGS if flag.get("sev") == "HIGH"]


def search_projects(query: str) -> list[dict]:
    q = (query or "").lower().strip()
    if not q:
        return []
    hits = []
    for project in PROJECTS:
        blob = " ".join(
            str(project.get(k, ""))
            for k in ("id", "title", "country", "donor", "sector", "status")
        ).lower()
        if q in blob:
            hits.append(dict(project))
    return hits


def run_tool(name: str, args: dict | None = None) -> object:
    args = args or {}
    if name == "lookup_project":
        return lookup_project(args.get("id") or args.get("project_id") or "")
    if name == "list_high_risks":
        return list_high_risks()
    if name == "search_projects":
        return search_projects(args.get("query") or args.get("q") or "")
    raise ValueError(f"Unknown tool: {name}")
