from __future__ import annotations

from fastapi import FastAPI
from fastapi.responses import HTMLResponse
from pydantic import BaseModel, Field

from app.db import list_notes, save_note
from app.extract import extract

app = FastAPI(
    title="Shamba Brief",
    version="0.1.0",
    description="Grounded extractor for coffee field notes. Missing facts stay empty.",
)


class ExtractIn(BaseModel):
    text: str = Field(min_length=1)
    use_llm: bool = False
    persist: bool = False


@app.get("/health")
def health():
    return {"status": "healthy"}


@app.post("/extract")
def post_extract(body: ExtractIn):
    fields = extract(body.text, use_llm=body.use_llm)
    if body.persist:
        saved = save_note(body.text, fields)
        return {"fields": fields, "saved": saved}
    return {"fields": fields}


@app.get("/notes")
def get_notes():
    return list_notes()


@app.post("/notes")
def post_notes(body: ExtractIn):
    fields = extract(body.text, use_llm=body.use_llm)
    saved = save_note(body.text, fields)
    return saved


INDEX = """<!doctype html>
<html lang="en">
<meta charset="utf-8">
<title>Shamba Brief</title>
<style>
  body { font-family: ui-sans-serif, system-ui, sans-serif; max-width: 42rem; margin: 2rem auto; color: #0E1B14; }
  textarea { width: 100%; min-height: 8rem; }
  pre { background: #F7FAF8; padding: 1rem; overflow: auto; }
  button { background: #1D9E75; color: white; border: 0; padding: .5rem 1rem; }
</style>
<h1>Shamba Brief</h1>
<p>Paste a field note. Extract farmer, crop, plot, GPS <em>only if they appear in the text</em>.</p>
<textarea id="t" placeholder="Visited Jane Wanjiku at plot P-14. Crop: coffee. GPS -0.4218, 36.9472."></textarea>
<p><label><input type="checkbox" id="llm"> use OpenAI (optional, grounded)</label></p>
<p><button type="button" id="go">Extract</button></p>
<pre id="out">{}</pre>
<script>
document.getElementById('go').onclick = async () => {
  const text = document.getElementById('t').value;
  const use_llm = document.getElementById('llm').checked;
  const r = await fetch('/extract', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({text, use_llm})
  });
  document.getElementById('out').textContent = JSON.stringify(await r.json(), null, 2);
};
</script>
</html>
"""


@app.get("/", response_class=HTMLResponse)
def index():
    return INDEX
