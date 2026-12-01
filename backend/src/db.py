import sqlite3
import json
import datetime
from pathlib import Path
from typing import List, Optional

try:
    from .config import BASE_DIR
except ImportError:
    from config import BASE_DIR

DB_PATH = BASE_DIR / "campus_rag.sqlite"


def get_db():
    conn = sqlite3.connect(str(DB_PATH))
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    """Create local SQLite tables and safely migrate columns for per-user sessions."""
    with get_db() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS sessions (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                user_name TEXT DEFAULT 'Student',
                created_at TEXT NOT NULL,
                user_id TEXT,
                tag TEXT DEFAULT 'General'
            )
        """)

        # Safe migration: ensure user_id and tag columns exist
        cur = conn.execute("PRAGMA table_info(sessions)")
        columns = [row["name"] for row in cur.fetchall()]
        if "user_id" not in columns:
            conn.execute("ALTER TABLE sessions ADD COLUMN user_id TEXT")
        if "tag" not in columns:
            conn.execute("ALTER TABLE sessions ADD COLUMN tag TEXT DEFAULT 'General'")

        conn.execute("""
            CREATE TABLE IF NOT EXISTS messages (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                session_id TEXT NOT NULL,
                role TEXT NOT NULL,
                content TEXT NOT NULL,
                sources TEXT,
                created_at TEXT NOT NULL,
                FOREIGN KEY (session_id) REFERENCES sessions (id) ON DELETE CASCADE
            )
        """)

        # Ensure default session exists
        cur = conn.execute("SELECT id FROM sessions WHERE id = 'default'")
        if not cur.fetchone():
            now = datetime.datetime.now().isoformat()
            conn.execute(
                "INSERT INTO sessions (id, title, user_name, created_at, user_id) VALUES (?, ?, ?, ?, ?)",
                ("default", "General Study Session", "Student", now, None)
            )


def list_sessions(user_id: Optional[str] = None) -> List[dict]:
    with get_db() as conn:
        if user_id:
            rows = conn.execute(
                "SELECT id, title, user_name, created_at, user_id, COALESCE(tag, 'General') as tag FROM sessions WHERE user_id = ? ORDER BY created_at DESC",
                (user_id,)
            ).fetchall()
        else:
            rows = conn.execute(
                "SELECT id, title, user_name, created_at, user_id, COALESCE(tag, 'General') as tag FROM sessions ORDER BY created_at DESC"
            ).fetchall()
        return [dict(r) for r in rows]


def get_session(session_id: str, user_id: Optional[str] = None) -> Optional[dict]:
    with get_db() as conn:
        if user_id:
            row = conn.execute(
                "SELECT id, title, user_name, created_at, user_id, COALESCE(tag, 'General') as tag FROM sessions WHERE id = ? AND user_id = ?",
                (session_id, user_id)
            ).fetchone()
        else:
            row = conn.execute(
                "SELECT id, title, user_name, created_at, user_id, COALESCE(tag, 'General') as tag FROM sessions WHERE id = ?",
                (session_id,)
            ).fetchone()
        return dict(row) if row else None


def create_session(
    session_id: str,
    title: str = "New Study Session",
    user_name: str = "Student",
    user_id: Optional[str] = None,
    tag: str = "General",
) -> dict:
    now = datetime.datetime.now().isoformat()
    with get_db() as conn:
        conn.execute(
            "INSERT OR REPLACE INTO sessions (id, title, user_name, created_at, user_id, tag) VALUES (?, ?, ?, ?, ?, ?)",
            (session_id, title, user_name, now, user_id, tag)
        )
    return {"id": session_id, "title": title, "user_name": user_name, "created_at": now, "user_id": user_id, "tag": tag}


def update_session(
    session_id: str,
    title: Optional[str] = None,
    tag: Optional[str] = None,
    user_id: Optional[str] = None,
) -> Optional[dict]:
    with get_db() as conn:
        existing = get_session(session_id, user_id)
        if not existing:
            return None

        new_title = title if title is not None else existing.get("title")
        new_tag = tag if tag is not None else existing.get("tag", "General")

        conn.execute(
            "UPDATE sessions SET title = ?, tag = ? WHERE id = ?",
            (new_title, new_tag, session_id)
        )
        return get_session(session_id, user_id)


def delete_session(session_id: str, user_id: Optional[str] = None) -> bool:
    with get_db() as conn:
        if user_id:
            row = conn.execute(
                "SELECT 1 FROM sessions WHERE id = ? AND user_id = ?",
                (session_id, user_id)
            ).fetchone()
            if not row:
                return False

        conn.execute("DELETE FROM messages WHERE session_id = ?", (session_id,))
        conn.execute("DELETE FROM sessions WHERE session_id = ?", (session_id,))
        return True


def get_session_messages(session_id: str, user_id: Optional[str] = None) -> Optional[List[dict]]:
    with get_db() as conn:
        if user_id:
            row = conn.execute(
                "SELECT 1 FROM sessions WHERE id = ? AND user_id = ?",
                (session_id, user_id)
            ).fetchone()
            if not row:
                return None

        rows = conn.execute(
            "SELECT role, content, sources, created_at FROM messages WHERE session_id = ? ORDER BY id ASC",
            (session_id,)
        ).fetchall()
        messages = []
        for r in rows:
            sources = []
            if r["sources"]:
                try:
                    sources = json.loads(r["sources"])
                except Exception:
                    pass
            messages.append({
                "role": r["role"],
                "content": r["content"],
                "sources": sources,
                "created_at": r["created_at"],
            })
        return messages


def add_message(session_id: str, role: str, content: str, sources: Optional[List[dict]] = None):
    now = datetime.datetime.now().isoformat()
    sources_json = json.dumps(sources or [])
    with get_db() as conn:
        conn.execute(
            "INSERT INTO messages (session_id, role, content, sources, created_at) VALUES (?, ?, ?, ?, ?)",
            (session_id, role, content, sources_json, now)
        )


def infer_topic_tag(text: str) -> str:
    """Infer a topic/course tag from text content."""
    lower = text.lower()
    if any(k in lower for k in ["daa", "algorithm", "asymptotic", "sort", "graph", "tree", "dynamic programming", "greedy", "complexity", "big-o", "np-"]):
        return "DAA"
    if any(k in lower for k in ["anatomy", "physiology", "bone", "muscle", "cell", "tissue", "organ", "system", "neuron", "cardiac"]):
        return "Anatomy"
    if any(k in lower for k in ["exam", "syllabus", "question paper", "quiz", "marks", "unit"]):
        return "Exams"
    return "General"


def save_chat_turn(
    session_id: Optional[str],
    user_id: str,
    user_email: str,
    question: str,
    answer: str,
    sources: Optional[List[dict]] = None,
) -> bool:
    """
    Safely save a user query and assistant response into SQLite.
    Verifies that the session belongs to user_id. If the session doesn't exist,
    creates it owned by user_id. If it belongs to a different user, skips saving.
    """
    if not session_id:
        return False

    q_clean = question.strip()
    auto_title = (q_clean[:38] + "...") if len(q_clean) > 38 else (q_clean or "Study Session")
    tag = infer_topic_tag(q_clean)

    existing = get_session(session_id)
    if existing:
        if existing.get("user_id") and existing.get("user_id") != user_id:
            return False
        # If still default title, auto-title it on first message
        if existing.get("title") in {"New Study Session", "Study Session", "General Study Session"}:
            update_session(session_id, title=auto_title, tag=tag, user_id=user_id)
    else:
        create_session(
            session_id,
            title=auto_title,
            user_name=user_email,
            user_id=user_id,
            tag=tag,
        )

    add_message(session_id, "user", question)
    add_message(session_id, "assistant", answer, sources)
    return True


# Initialize schema on load
init_db()
