from app.extract import extract, ground


def test_ground_drops_invented_farmer():
    source = "Plot B-22 has coffee trees. Farmer was not on site."
    fake_llm = {
        "farmer_name": "Invented Person",
        "crop": "coffee",
        "plot_id": "B-22",
        "gps": "1.0, 2.0",
    }
    got = ground(fake_llm, source)
    assert got["farmer_name"] is None
    assert got["gps"] is None
    assert got["crop"] == "coffee"
    assert got["plot_id"] == "B-22"


def test_ground_keeps_attested_gps():
    source = "GPS -0.4218, 36.9472. Crop: coffee."
    got = ground(
        {"farmer_name": None, "crop": "coffee", "plot_id": None, "gps": "-0.4218, 36.9472"},
        source,
    )
    assert got["gps"] == "-0.4218, 36.9472"
    assert got["crop"] == "coffee"


def test_extract_without_key_ignores_use_llm():
    result = extract("Crop: coffee.", use_llm=True)
    assert result["extractor"] == "rules"
    assert result["crop"] == "coffee"
    assert result["farmer_name"] is None
