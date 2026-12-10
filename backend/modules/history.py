"""Lightweight local command-history store (SQLite) — backs the 'Database' dashboard section.
Every voice/text command that goes through /api/command gets logged here."""
import json
import datetime
import os
import sqlite3

DB_PATH = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "data", "history.db"))


def _connect():
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.execute("""
        CREATE TABLE IF NOT EXISTS history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            timestamp TEXT NOT NULL,
            input TEXT NOT NULL,
            output TEXT NOT NULL,
            actions TEXT NOT NULL
        )
    """)
    return conn


def log_command(input_text: str, output_text: str, actions: list) -> None:
    conn = _connect()
    try:
        conn.execute(
            "INSERT INTO history (timestamp, input, output, actions) VALUES (?, ?, ?, ?)",
            (datetime.datetime.now().isoformat(), input_text, output_text, json.dumps(actions)),
        )
        conn.commit()
    except Exception:
        pass  # history logging must never break the main command pipeline
    finally:
        conn.close()


def get_history(limit: int = 50) -> list:
    conn = _connect()
    try:
        cur = conn.execute(
            "SELECT id, timestamp, input, output, actions FROM history ORDER BY id DESC LIMIT ?",
            (limit,),
        )
        rows = cur.fetchall()
    finally:
        conn.close()

    result = []
    for id_, ts, inp, out, actions_json in rows:
        try:
            actions = json.loads(actions_json)
        except Exception:
            actions = []
        action_types = sorted({a.get("type") for a in actions if isinstance(a, dict) and a.get("type")})
        result.append({"id": id_, "timestamp": ts, "input": inp, "output": out, "action_types": action_types})
    return result


def get_stats() -> dict:
    conn = _connect()
    try:
        total = conn.execute("SELECT COUNT(*) FROM history").fetchone()[0]
        today = conn.execute(
            "SELECT COUNT(*) FROM history WHERE date(timestamp) = date('now', 'localtime')"
        ).fetchone()[0]
    finally:
        conn.close()
    return {"total_commands": total, "commands_today": today}
