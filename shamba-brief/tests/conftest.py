import os
import tempfile

import pytest

os.environ.pop("OPENAI_API_KEY", None)
os.environ["SHAMBA_DB"] = tempfile.mktemp(suffix=".db")


@pytest.fixture(autouse=True)
def _fresh_db(tmp_path, monkeypatch):
    monkeypatch.setenv("SHAMBA_DB", str(tmp_path / "notes.db"))
    yield
