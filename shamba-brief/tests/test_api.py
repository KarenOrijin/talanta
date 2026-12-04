from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health():
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json()["status"] == "healthy"


def test_index_html():
    r = client.get("/")
    assert r.status_code == 200
    assert "Shamba Brief" in r.text


def test_extract_endpoint_gold():
    r = client.post(
        "/extract",
        json={"text": "Visited Jane Wanjiku at plot P-14. Crop: coffee. GPS -0.4218, 36.9472."},
    )
    assert r.status_code == 200
    fields = r.json()["fields"]
    assert fields["farmer_name"] == "Jane Wanjiku"
    assert fields["crop"] == "coffee"
    assert fields["plot_id"] == "P-14"
    assert fields["gps"] == "-0.4218, 36.9472"
    assert fields["extractor"] == "rules"


def test_extract_empty_note_rejected():
    r = client.post("/extract", json={"text": ""})
    assert r.status_code == 422
