"""Optional OpenAI Chat Completions. Never log the API key."""
from __future__ import annotations

import json
import os

from brief.ground import REFUSAL, ground_answer

OPENAI_URL = "https://api.openai.com/v1/chat/completions"

SYSTEM = (
    "You answer questions about THIS Talanta seed portfolio only. "
    "Use the provided chunks. If the chunks do not contain the answer, refuse. "
    "Never invent project IDs, donors, or dollar amounts. "
    "Return a JSON object with keys: "
    "answer (string), citation_ids (array of chunk ids from the list you were given), "
    "refused (boolean). citation_ids must be drawn from the provided chunk ids only."
)


class LLMError(Exception):
    """Raised when the OpenAI key is missing or the request fails."""


def llm_configured() -> bool:
    return bool(os.environ.get("OPENAI_API_KEY", "").strip())


def complete(messages: list[dict], tools: list | None = None) -> dict:
    """Call OpenAI Chat Completions. Raises LLMError if no key.

    Returns the assistant message dict (content and optional tool_calls).
    Tests patch this function; they never hit the network.
    """
    key = os.environ.get("OPENAI_API_KEY", "").strip()
    if not key:
        raise LLMError("OPENAI_API_KEY is not set")

    import httpx

    body: dict = {
        "model": os.environ.get("OPENAI_MODEL", "gpt-4o-mini"),
        "temperature": 0,
        "messages": messages,
    }
    if tools:
        body["tools"] = tools
        body["tool_choice"] = "auto"
    else:
        body["response_format"] = {"type": "json_object"}

    try:
        response = httpx.post(
            OPENAI_URL,
            headers={"Authorization": f"Bearer {key}"},
            json=body,
            timeout=30.0,
        )
        response.raise_for_status()
        return response.json()["choices"][0]["message"]
    except LLMError:
        raise
    except Exception:
        raise LLMError("OpenAI request failed") from None


def _message_content(result) -> str:
    if isinstance(result, str):
        return result
    if isinstance(result, dict):
        if result.get("content"):
            return result["content"]
        choices = result.get("choices")
        if choices:
            return (choices[0].get("message") or {}).get("content") or ""
    return ""


def _parse_payload(content: str) -> dict:
    try:
        data = json.loads(content)
        if isinstance(data, dict):
            return data
    except (json.JSONDecodeError, TypeError):
        pass
    return {"answer": content or "", "citation_ids": [], "refused": False}


def _format_chunks(chunks: list[dict]) -> str:
    lines = []
    for c in chunks:
        lines.append(f"[{c.get('id')}] {c.get('title')}\n{c.get('text')}")
    return "\n\n".join(lines) if lines else "(no chunks retrieved)"


def ask_llm(question: str, chunks: list[dict]) -> dict:
    allowed = [c["id"] for c in chunks if c.get("id")]
    user = (
        f"Question: {question}\n\n"
        f"Chunks:\n{_format_chunks(chunks)}\n\n"
        f"Allowed citation ids: {allowed}"
    )
    result = complete(
        [
            {"role": "system", "content": SYSTEM},
            {"role": "user", "content": user},
        ]
    )
    data = _parse_payload(_message_content(result))
    allowed_set = set(allowed)
    citation_ids = [c for c in (data.get("citation_ids") or []) if c in allowed_set]
    answer = data.get("answer") or ""
    if data.get("refused"):
        grounded = ground_answer(answer, chunks, citation_ids=citation_ids)
        return {
            "answer": grounded["answer"] if grounded["refused"] else (answer or REFUSAL),
            "citation_ids": citation_ids,
            "refused": True,
        }
    return ground_answer(answer, chunks, citation_ids=citation_ids)
