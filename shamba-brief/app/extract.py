"""Grounded field-note extractor.

Rules are the default. Optional OpenAI proposes fields, then `ground()`
drops anything that is not a substring of the source note.
"""
from __future__ import annotations

import json
import os
import re
from typing import Any

CROPS = ("coffee", "cocoa", "tea", "avocado")

# Inner (?-i) keeps names title-case so "at plot" is not swallowed.
NAME = r"(?-i:([A-Z][a-z]+(?:\s+[A-Z][a-z]+)+))"
FARMER_PATTERNS = [
    re.compile(rf"farmer\s*:\s*{NAME}", re.I),
    re.compile(rf"farmer\s+{NAME}", re.I),
    re.compile(rf"visited\s+{NAME}", re.I),
]

PLOT_PATTERNS = [
    re.compile(r"plot(?:\s+id)?\s*:?\s*([A-Z][A-Z0-9]*(?:-[\w]+)?)", re.I),
]

GPS_PATTERN = re.compile(r"(-?\d{1,2}\.\d{2,})\s*,\s*(-?\d{1,3}\.\d{2,})")

CROP_LABELED = re.compile(r"crop\s*:?\s*(coffee|cocoa|tea|avocado)\b", re.I)
CROP_GROWING = re.compile(r"\b(?:growing|has)\s+(coffee|cocoa|tea|avocado)\b", re.I)
CROP_TREES = re.compile(r"\b(coffee|cocoa|tea|avocado)\s+trees\b", re.I)

EMPTY = {
    "farmer_name": None,
    "crop": None,
    "plot_id": None,
    "gps": None,
}


def _norm_crop(value: str | None) -> str | None:
    if not value:
        return None
    v = value.strip().lower()
    return v if v in CROPS else None


def extract_rules(text: str) -> dict[str, Any]:
    """Pull fields only via patterns. Never invent."""
    out = dict(EMPTY)

    for pat in FARMER_PATTERNS:
        m = pat.search(text)
        if m:
            name = m.group(1).strip()
            # "Farmer was not on site" must not become a name.
            if name.lower() not in {"was", "not", "the"} and " " in name:
                out["farmer_name"] = name
                break

    for pat in PLOT_PATTERNS:
        m = pat.search(text)
        if m:
            pid = m.group(1).strip().rstrip(".,;")
            if pid.lower() not in {"unmarked", "unknown", "id"}:
                out["plot_id"] = pid
                break

    gps = GPS_PATTERN.search(text)
    if gps:
        out["gps"] = f"{gps.group(1)}, {gps.group(2)}"

    labeled = CROP_LABELED.search(text)
    growing = CROP_GROWING.search(text)
    trees = CROP_TREES.search(text)
    crop_raw = None
    if labeled:
        crop_raw = labeled.group(1)
    elif growing:
        crop_raw = growing.group(1)
    elif trees:
        crop_raw = trees.group(1)
    out["crop"] = _norm_crop(crop_raw)

    return out


def attested(value: str | None, source: str) -> bool:
    if value is None or value == "":
        return True
    return value.lower() in source.lower()


def ground(proposed: dict[str, Any], source: str) -> dict[str, Any]:
    """Keep a field only if its value appears in the source text."""
    out = dict(EMPTY)
    farmer = proposed.get("farmer_name") or None
    crop = _norm_crop(proposed.get("crop"))
    plot = proposed.get("plot_id") or None
    gps = proposed.get("gps") or None

    out["farmer_name"] = farmer if attested(farmer, source) else None
    out["crop"] = crop if attested(crop, source) else None
    out["plot_id"] = plot if attested(plot, source) else None
    if gps and attested(gps.replace(" ", ""), source.replace(" ", "")):
        out["gps"] = gps
    elif gps:
        # Accept "lat, lon" if both numbers appear.
        parts = [p.strip() for p in str(gps).split(",")]
        if len(parts) == 2 and all(attested(p, source) for p in parts):
            out["gps"] = f"{parts[0]}, {parts[1]}"
        else:
            out["gps"] = None
    return out


def _openai_propose(text: str) -> dict[str, Any] | None:
    key = os.environ.get("OPENAI_API_KEY", "").strip()
    if not key:
        return None
    import httpx

    model = os.environ.get("OPENAI_MODEL", "gpt-4o-mini")
    body = {
        "model": model,
        "temperature": 0,
        "response_format": {"type": "json_object"},
        "messages": [
            {
                "role": "system",
                "content": (
                    "Extract farmer_name, crop, plot_id, gps from a field note. "
                    "Use null when the note does not state the fact. "
                    "Never guess. Return JSON with those four keys only."
                ),
            },
            {"role": "user", "content": text},
        ],
    }
    try:
        r = httpx.post(
            "https://api.openai.com/v1/chat/completions",
            headers={"Authorization": f"Bearer {key}"},
            json=body,
            timeout=20.0,
        )
        r.raise_for_status()
        content = r.json()["choices"][0]["message"]["content"]
        return json.loads(content)
    except Exception:
        return None


def extract(text: str, use_llm: bool = False) -> dict[str, Any]:
    """Return fields plus `extractor` naming the path used."""
    source = text or ""
    rules = extract_rules(source)
    if use_llm:
        proposed = _openai_propose(source)
        if proposed is not None:
            grounded = ground(proposed, source)
            return {**grounded, "extractor": "openai+grounded"}
    return {**rules, "extractor": "rules"}
