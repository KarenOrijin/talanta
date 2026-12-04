"""Drop unattested project ids, dollar amounts, and citation ids."""
from __future__ import annotations

import re

from brief.corpus import known_project_ids

PROJECT_ID_RE = re.compile(r"[A-Z]{2,5}/[A-Z0-9]+/[0-9]+")
MONEY_RE = re.compile(
    r"\$[\d,]+(?:\.\d+)?(?:\s*(?:[BMK]|[Bb]illion|[Mm]illion|[Tt]housand))?"
)

REFUSAL = (
    "I cannot answer from this portfolio seed. "
    "That donor, project, or figure is not in the retrieved documents."
)


def chunk_source(chunks: list[dict], extra_text: str = "") -> str:
    parts = [extra_text or ""]
    for c in chunks or []:
        parts.append(c.get("id") or "")
        parts.append(c.get("title") or "")
        parts.append(c.get("text") or "")
    return " ".join(parts)


def attested(value: str | None, source: str) -> bool:
    if value is None or value == "":
        return True
    return value.lower() in (source or "").lower()


def ground_answer(
    answer: str,
    chunks: list[dict],
    extra_text: str = "",
    citation_ids: list[str] | None = None,
) -> dict:
    """Keep only facts attested by retrieved chunks (plus optional tool text).

    Returns {answer, citation_ids, refused}. Citation ids not in the retrieved
    set are dropped. Invented project ids matching PROJECT_ID_RE refuse.
    Dollar amounts that are not in the chunks are stripped; if that leaves
    an invented claim, the answer is refused.
    """
    source = chunk_source(chunks, extra_text)
    allowed = [c["id"] for c in (chunks or []) if c.get("id")]
    allowed_set = set(allowed)
    known = known_project_ids()

    kept_cites: list[str] = []
    for cid in citation_ids or []:
        if cid in allowed_set and cid not in kept_cites:
            kept_cites.append(cid)

    text = answer or ""
    fake_ids: list[str] = []
    for pid in PROJECT_ID_RE.findall(text):
        in_chunks = pid.lower() in source.lower()
        in_seed = pid in known
        if not in_chunks:
            fake_ids.append(pid)
            if not in_seed:
                # Invented id — hard refuse even after strip.
                return {"answer": REFUSAL, "citation_ids": [], "refused": True}

    unattested_money: list[str] = []
    for money in MONEY_RE.findall(text):
        if attested(money, source):
            continue
        digits = re.sub(r"[^\d.]", "", money)
        if digits and digits in source.replace(",", ""):
            continue
        unattested_money.append(money)

    cleaned = text
    for tok in fake_ids + unattested_money:
        cleaned = cleaned.replace(tok, "")
    cleaned = re.sub(r"\s{2,}", " ", cleaned).strip(" \t\n,;.-")

    if fake_ids:
        return {"answer": REFUSAL, "citation_ids": [], "refused": True}

    if unattested_money:
        if len(cleaned) < 24:
            return {"answer": REFUSAL, "citation_ids": [], "refused": True}
        return {
            "answer": cleaned,
            "citation_ids": kept_cites or allowed,
            "refused": False,
        }

    return {
        "answer": text,
        "citation_ids": kept_cites or allowed,
        "refused": False,
    }
