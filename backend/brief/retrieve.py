"""Lexical retrieve over the seed corpus. No network."""
from __future__ import annotations

import re

from brief.corpus import build_docs

TOKEN_RE = re.compile(r"[a-z0-9]+", re.I)

STOP = {
    "a",
    "an",
    "the",
    "is",
    "are",
    "was",
    "were",
    "be",
    "of",
    "in",
    "on",
    "for",
    "to",
    "and",
    "or",
    "what",
    "who",
    "which",
    "how",
    "many",
    "much",
    "does",
    "do",
    "did",
    "with",
    "from",
    "that",
    "this",
    "about",
    "into",
    "by",
    "at",
    "as",
    "it",
    "its",
    "vs",
}


def tokenize(text: str) -> list[str]:
    return [t for t in TOKEN_RE.findall((text or "").lower()) if t not in STOP and len(t) > 1]


def _score(q_tokens: list[str], doc: dict) -> int:
    blob = f"{doc.get('id', '')} {doc.get('title', '')} {doc.get('text', '')}".lower()
    title_blob = f"{doc.get('id', '')} {doc.get('title', '')}".lower()
    doc_tokens = tokenize(blob)
    score = 0
    for t in q_tokens:
        if t in title_blob:
            score += 3
        elif t in blob:
            score += 2
        else:
            for d in doc_tokens:
                if len(t) >= 4 and (t in d or d in t):
                    score += 1
                    break
    return score


def retrieve(question: str, k: int = 4) -> list[dict]:
    q_tokens = tokenize(question)
    scored: list[dict] = []
    for doc in build_docs():
        score = _score(q_tokens, doc) if q_tokens else 0
        if score > 0:
            scored.append(
                {
                    "id": doc["id"],
                    "title": doc["title"],
                    "text": doc["text"],
                    "score": score,
                }
            )
    scored.sort(key=lambda d: (-d["score"], d["id"]))
    return scored[:k]
