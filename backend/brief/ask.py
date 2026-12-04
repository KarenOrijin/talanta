"""Ask Brief: extractive always; optional OpenAI; optional tools. Persist Q&A."""
from __future__ import annotations

import json
import re
import sqlite3
from datetime import datetime, timezone
from pathlib import Path

from brief.corpus import build_docs
from brief.ground import REFUSAL, ground_answer
from brief.llm import LLMError, ask_llm, complete, llm_configured
from brief.retrieve import retrieve, tokenize
from brief.tools import TOOLS, run_tool

LOG_PATH = Path(__file__).resolve().parent.parent / "brief_log.db"
NAME_RE = re.compile(r"\b[A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)+\b")
MAX_TOOL_TURNS = 4


def _corpus_blob() -> str:
    return " ".join(
        f"{d.get('id', '')} {d.get('title', '')} {d.get('text', '')}" for d in build_docs()
    ).lower()


def _should_refuse_extractive(question: str, chunks: list[dict]) -> bool:
    if not chunks:
        return True
    blob = " ".join(
        f"{c.get('id', '')} {c.get('title', '')} {c.get('text', '')}" for c in chunks
    ).lower()
    corpus = _corpus_blob()
    for name in NAME_RE.findall(question or ""):
        first = name.split()[0].lower()
        if first in {"what", "which", "how", "who", "where", "when"}:
            continue
        if name.lower() not in corpus:
            return True
        if name.lower() not in blob:
            return True
    for tok in tokenize(question):
        if len(tok) >= 4 and tok not in corpus:
            return True
    return False


def extractive_answer(question: str, chunks: list[dict]) -> dict:
    if _should_refuse_extractive(question, chunks):
        return {"answer": REFUSAL, "citation_ids": [], "refused": True}
    parts = [c["text"].strip() for c in chunks[:3] if c.get("text")]
    answer = " ".join(parts)
    if len(answer) > 720:
        answer = answer[:717] + "..."
    return {
        "answer": answer,
        "citation_ids": [c["id"] for c in chunks if c.get("id")],
        "refused": False,
    }


def _persist(question: str, answer: str, mode: str, citations: list[str]) -> None:
    try:
        conn = sqlite3.connect(LOG_PATH)
        try:
            conn.execute(
                "CREATE TABLE IF NOT EXISTS brief_log ("
                "id INTEGER PRIMARY KEY AUTOINCREMENT,"
                "question TEXT,"
                "answer TEXT,"
                "mode TEXT,"
                "citations TEXT,"
                "created_at TEXT)"
            )
            conn.execute(
                "INSERT INTO brief_log (question, answer, mode, citations, created_at) "
                "VALUES (?, ?, ?, ?, ?)",
                (
                    question,
                    answer,
                    mode,
                    json.dumps(citations),
                    datetime.now(timezone.utc).isoformat(),
                ),
            )
            conn.commit()
        finally:
            conn.close()
    except Exception:
        return


def _public_chunks(chunks: list[dict]) -> list[dict]:
    out = []
    for c in chunks:
        out.append(
            {
                "id": c.get("id"),
                "title": c.get("title"),
                "text": c.get("text"),
                "score": c.get("score", 0),
            }
        )
    return out


def _tool_call_list(message) -> list[dict]:
    if not isinstance(message, dict):
        return []
    return message.get("tool_calls") or []


def _parse_tool_args(raw) -> dict:
    if isinstance(raw, dict):
        return raw
    try:
        data = json.loads(raw or "{}")
        return data if isinstance(data, dict) else {}
    except (json.JSONDecodeError, TypeError):
        return {}


def _ask_with_tools(question: str, chunks: list[dict]) -> dict:
    chunk_lines = []
    for c in chunks:
        chunk_lines.append(f"[{c.get('id')}] {c.get('title')}\n{c.get('text')}")
    system = (
        "You answer questions about THIS Talanta seed portfolio only. "
        "You may call lookup_project, list_high_risks, or search_projects. "
        "After tools, answer ONLY from tool results and the provided chunks. "
        "Never invent project IDs, donors, or dollar amounts. "
        "Return JSON with keys answer, citation_ids, refused. "
        f"Allowed citation ids: {[c.get('id') for c in chunks]}"
    )
    messages: list[dict] = [
        {"role": "system", "content": system},
        {
            "role": "user",
            "content": f"Question: {question}\n\nChunks:\n" + "\n\n".join(chunk_lines),
        },
    ]
    tool_texts: list[str] = []
    final_content = ""
    for _ in range(MAX_TOOL_TURNS):
        message = complete(messages, tools=TOOLS)
        if not isinstance(message, dict):
            final_content = str(message)
            break
        calls = _tool_call_list(message)
        if calls:
            messages.append(message)
            for call in calls:
                fn = call.get("function") or {}
                name = fn.get("name") or ""
                args = _parse_tool_args(fn.get("arguments"))
                try:
                    payload = json.dumps(run_tool(name, args), default=str)
                except Exception as exc:
                    payload = json.dumps({"error": str(exc)})
                tool_texts.append(payload)
                messages.append(
                    {
                        "role": "tool",
                        "tool_call_id": call.get("id") or name,
                        "content": payload,
                    }
                )
            continue
        final_content = message.get("content") or ""
        break

    extra = "\n".join(tool_texts)
    try:
        data = json.loads(final_content) if final_content else {}
        if not isinstance(data, dict):
            data = {"answer": final_content, "citation_ids": [], "refused": False}
    except (json.JSONDecodeError, TypeError):
        data = {"answer": final_content, "citation_ids": [], "refused": False}

    allowed = {c["id"] for c in chunks if c.get("id")}
    citation_ids = [c for c in (data.get("citation_ids") or []) if c in allowed]
    answer = data.get("answer") or ""
    if data.get("refused"):
        grounded = ground_answer(
            answer, chunks, extra_text=extra, citation_ids=citation_ids
        )
        return {
            "answer": grounded["answer"] if grounded["refused"] else (answer or REFUSAL),
            "citation_ids": citation_ids,
            "refused": True,
        }
    return ground_answer(answer, chunks, extra_text=extra, citation_ids=citation_ids)


def ask(question: str, use_llm: bool = False, use_tools: bool = False) -> dict:
    chunks = retrieve(question, k=4)

    if use_tools and llm_configured():
        try:
            result = _ask_with_tools(question, chunks)
            packed = {
                "answer": result["answer"],
                "citation_ids": result["citation_ids"],
                "refused": result["refused"],
                "mode": "tools+grounded",
                "chunks": _public_chunks(chunks),
            }
            _persist(question, packed["answer"], packed["mode"], packed["citation_ids"])
            return packed
        except LLMError:
            pass

    if use_llm:
        try:
            result = ask_llm(question, chunks)
            packed = {
                "answer": result["answer"],
                "citation_ids": result["citation_ids"],
                "refused": result["refused"],
                "mode": "openai+grounded",
                "chunks": _public_chunks(chunks),
            }
            _persist(question, packed["answer"], packed["mode"], packed["citation_ids"])
            return packed
        except LLMError:
            pass

    result = extractive_answer(question, chunks)
    packed = {
        "answer": result["answer"],
        "citation_ids": result["citation_ids"],
        "refused": result["refused"],
        "mode": "extractive",
        "chunks": _public_chunks(chunks),
    }
    _persist(question, packed["answer"], packed["mode"], packed["citation_ids"])
    return packed
