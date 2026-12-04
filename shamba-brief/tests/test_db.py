from app.db import get_note, list_notes, save_note
from app.extract import extract_rules


def test_sqlite_roundtrip():
    text = "Farmer: Samuel Kipchoge. Growing coffee on plot KIM-3."
    fields = {**extract_rules(text), "extractor": "rules"}
    saved = save_note(text, fields)
    assert saved["id"] >= 1
    assert saved["farmer_name"] == "Samuel Kipchoge"
    assert saved["gps"] is None
    again = get_note(saved["id"])
    assert again["plot_id"] == "KIM-3"
    assert list_notes()[0]["id"] == saved["id"]
