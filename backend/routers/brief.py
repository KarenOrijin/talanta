from pydantic import BaseModel, Field

from fastapi import APIRouter

from brief.ask import ask
from brief.corpus import build_docs
from brief.llm import llm_configured

router = APIRouter()


class AskBody(BaseModel):
    question: str = Field(min_length=3)
    use_llm: bool = False
    use_tools: bool = False


@router.get("/api/brief/status")
def brief_status():
    return {"llm_configured": llm_configured(), "docs": len(build_docs())}


@router.post("/api/brief/ask")
def brief_ask(body: AskBody):
    result = ask(body.question, use_llm=body.use_llm, use_tools=body.use_tools)
    return {
        "answer": result["answer"],
        "citation_ids": result["citation_ids"],
        "refused": result["refused"],
        "mode": result["mode"],
        "chunks": [
            {"id": c.get("id"), "title": c.get("title"), "score": c.get("score", 0)}
            for c in result.get("chunks") or []
        ],
    }
