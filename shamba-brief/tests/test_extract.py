import json
from pathlib import Path

import pytest

from app.extract import extract_rules

GOLD = json.loads(Path("evals/gold.json").read_text())


@pytest.mark.parametrize("case", GOLD, ids=[c["id"] for c in GOLD])
def test_gold_set(case):
    got = extract_rules(case["text"])
    assert got == case["expect"]


def test_missing_gps_stays_empty():
    got = extract_rules("Farmer: Samuel Kipchoge. Growing coffee on plot KIM-3.")
    assert got["gps"] is None
    assert got["farmer_name"] == "Samuel Kipchoge"


def test_weather_note_extracts_nothing():
    got = extract_rules("Heavy rain this morning. Access road muddy.")
    assert got == {
        "farmer_name": None,
        "crop": None,
        "plot_id": None,
        "gps": None,
    }
