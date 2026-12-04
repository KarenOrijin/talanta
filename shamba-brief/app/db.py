"""SQLite persistence for extracted notes."""
from __future__ import annotations

import os
import sqlite3
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

DEFAULT_PATH = Path(__file__).resolve().parent.parent / "notes.db"


def db_path() -> Path:
    override = os.environ.get("SHAMBA_DB")
    return Path(override) if override else DEFAULT_PATH


def connect() -> sqlite3.Connection:
    path = db_path()
    path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(path)
    conn.row_factory = sqlite3.Row
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS notes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            raw_text TEXT NOT NULL,
            farmer_name TEXT,
            crop TEXT,
            plot_id TEXT,
            gps TEXT,
            extractor TEXT NOT NULL,
            created_at TEXT NOT NULL
        )
        """
    )
    conn.commit()
    return conn


def save_note(raw_text: str, fields: dict[str, Any]) -> dict[str, Any]:
    now = datetime.now(timezone.utc).isoformat(timespec="seconds")
    with connect() as conn:
        cur = conn.execute(
            """
            INSERT INTO notes (raw_text, farmer_name, crop, plot_id, gps, extractor, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                raw_text,
                fields.get("farmer_name"),
                fields.get("crop"),
                fields.get("plot_id"),
                fields.get("gps"),
                fields.get("extractor") or "rules",
                now,
            ),
        )
        conn.commit()
        row_id = cur.lastrowid
    return get_note(row_id)


def get_note(note_id: int) -> dict[str, Any] | None:
    with connect() as conn:
        row = conn.execute("SELECT * FROM notes WHERE id = ?", (note_id,)).fetchone()
    return dict(row) if row else None


def list_notes(limit: int = 50) -> list[dict[str, Any]]:
    with connect() as conn:
        rows = conn.execute(
            "SELECT * FROM notes ORDER BY id DESC LIMIT ?", (limit,)
        ).fetchall()
    return [dict(r) for r in rows]
