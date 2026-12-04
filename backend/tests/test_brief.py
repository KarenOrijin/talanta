"""Brief grounded Q&A — run with: pytest tests/ -v (no OpenAI key required)."""
import json

import pytest
from fastapi.testclient import TestClient

from brief.ask import ask
from brief.ground import ground_answer
from brief.retrieve import retrieve
from brief.tools import lookup_project
from main import app

client = TestClient(app)


def test_retrieve_kenya_geothermal_overdue():
    hits = retrieve("Kenya geothermal overdue")
    assert hits
    top = hits[0]
    blob = f"{top['id']} {top['title']} {top['text']}"
    assert "GCF/FP/201" in blob or "Kenya Geothermal" in blob


def test_moon_bank_refused():
    result = ask("What is the Moon Bank donor commitment?")
    assert result["refused"] is True
    answer = result["answer"]
    assert not (
        "moon bank" in answer.lower() and "$" in answer
    ), "must not invent a dollar amount for Moon Bank"


def test_gcf_readiness_not_refused():
    result = ask("What is in the seed for GCF Readiness Programme?")
    assert result["refused"] is False
    ans = result["answer"].lower()
    assert "gcf" in ans or "readiness" in ans


def test_ground_answer_strips_hallucinated_id_and_money():
    chunks = retrieve("Kenya geothermal overdue")
    out = ground_answer(
        "Project FAKE/XX/1 is worth $99B according to the model.",
        chunks,
    )
    assert out["refused"] is True or (
        "$99B" not in out["answer"] and "FAKE/XX/1" not in out["answer"]
    )
    assert "$99B" not in out["answer"]
    assert "FAKE/XX/1" not in out["answer"]


def test_ask_active_projects_count():
    r = client.post(
        "/api/brief/ask",
        json={"question": "How many active projects are in the seed?"},
    )
    assert r.status_code == 200
    data = r.json()
    assert "10" in data["answer"]
    assert data["citation_ids"] or "10" in data["answer"]


def test_ask_short_question_422():
    r = client.post("/api/brief/ask", json={"question": "hi"})
    assert r.status_code == 422
    empty = client.post("/api/brief/ask", json={"question": ""})
    assert empty.status_code == 422


def test_brief_status_ci(monkeypatch):
    monkeypatch.delenv("OPENAI_API_KEY", raising=False)
    r = client.get("/api/brief/status")
    assert r.status_code == 200
    data = r.json()
    assert data["llm_configured"] is False
    assert data["docs"] >= 10


def test_lookup_project_known_and_unknown():
    project = lookup_project("GCF/FP/201")
    assert "Kenya Geothermal" in project["title"]
    with pytest.raises(ValueError):
        lookup_project("NOPE/XX/0")


def test_nigeria_solar_report_gap_cites_afdb():
    result = ask("Nigeria solar report gap")
    joined = " ".join(result.get("citation_ids") or []) + " " + result["answer"]
    assert "AFDB/CLI/088" in joined


def test_patched_llm_hallucination_is_grounded(monkeypatch):
    from brief import llm

    def fake_complete(messages, tools=None):
        return {
            "content": json.dumps(
                {
                    "answer": (
                        "Farmer Amina on project FAKE/XX/1 received $99B "
                        "from the Moon Bank."
                    ),
                    "citation_ids": ["project:GCF/FP/201", "invented:doc"],
                    "refused": False,
                }
            )
        }

    monkeypatch.setattr(llm, "complete", fake_complete)
    result = ask("Kenya geothermal risk", use_llm=True)
    assert result["mode"] == "openai+grounded"
    assert result["refused"] is True or (
        "FAKE/XX/1" not in result["answer"] and "$99B" not in result["answer"]
    )
    assert "FAKE/XX/1" not in result["answer"]
    assert "$99B" not in result["answer"]
    assert "invented:doc" not in (result.get("citation_ids") or [])
