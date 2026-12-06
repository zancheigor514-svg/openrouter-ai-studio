
import sqlite3
from pathlib import Path

DATABASE_PATH = Path(__file__).resolve().parent / "history.db"


def initialize_database():
    connection = sqlite3.connect(DATABASE_PATH)

    connection.execute("""
        CREATE TABLE IF NOT EXISTS chat_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            model TEXT NOT NULL,
            message TEXT NOT NULL,
            response TEXT NOT NULL,
            prompt_tokens INTEGER DEFAULT 0,
            completion_tokens INTEGER DEFAULT 0,
            total_tokens INTEGER DEFAULT 0,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    connection.execute("""
        CREATE TABLE IF NOT EXISTS prompts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            content TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    connection.execute("""
        CREATE TABLE IF NOT EXISTS conversations (
            id TEXT PRIMARY KEY,
            title TEXT NOT NULL DEFAULT 'Nova conversa',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)
    connection.execute("""
        CREATE TABLE IF NOT EXISTS conversation_messages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
            role TEXT NOT NULL CHECK(role IN ('user', 'assistant')),
            content TEXT NOT NULL,
            model TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)
    connection.execute("""
        CREATE TABLE IF NOT EXISTS generated_files (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            conversation_message_id INTEGER NOT NULL REFERENCES conversation_messages(id) ON DELETE CASCADE,
            filename TEXT NOT NULL,
            content_type TEXT NOT NULL,
            content BLOB NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)
    connection.execute("""
        CREATE TABLE IF NOT EXISTS documents (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            filename TEXT NOT NULL,
            content_type TEXT NOT NULL,
            content TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)
    connection.execute("""
        CREATE TABLE IF NOT EXISTS document_chunks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            document_id INTEGER NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
            chunk_index INTEGER NOT NULL,
            content TEXT NOT NULL
        )
    """)

    # Adiciona novas colunas sem apagar o histórico existente.
    existing_columns = {
        row[1]
        for row in connection.execute(
            "PRAGMA table_info(chat_history)"
        ).fetchall()
    }

    new_columns = {
        "cost": "REAL",
        "latency_ms": "INTEGER",
        "protected_count": "INTEGER DEFAULT 0",
    }

    for column, data_type in new_columns.items():
        if column not in existing_columns:
            connection.execute(
                f"ALTER TABLE chat_history ADD COLUMN {column} {data_type}"
            )

    connection.commit()
    connection.close()


def save_interaction(
    model,
    message,
    response,
    usage,
    cost=None,
    latency_ms=None,
    protected_count=0,
    conversation_id=None,
    original_message=None
):
    connection = sqlite3.connect(DATABASE_PATH)
    connection.execute("PRAGMA foreign_keys = ON")

    connection.execute("""
        INSERT INTO chat_history (
            model,
            message,
            response,
            prompt_tokens,
            completion_tokens,
            total_tokens,
            cost,
            latency_ms,
            protected_count
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        model,
        message,
        response,
        usage.get("prompt_tokens", 0),
        usage.get("completion_tokens", 0),
        usage.get("total_tokens", 0),
        cost,
        latency_ms,
        protected_count
    ))

    assistant_message_id = None
    if conversation_id:
        connection.execute(
            "INSERT OR IGNORE INTO conversations (id, title) VALUES (?, ?)",
            (conversation_id, (original_message or message)[:80] or "Nova conversa")
        )
        connection.execute("""
            INSERT INTO conversation_messages (conversation_id, role, content, model)
            VALUES (?, 'user', ?, ?), (?, 'assistant', ?, ?)
        """, (conversation_id, original_message or message, model,
              conversation_id, response, model))
        assistant_message_id = connection.execute("""
            SELECT id FROM conversation_messages
            WHERE conversation_id = ? ORDER BY id DESC LIMIT 1
        """, (conversation_id,)).fetchone()[0]
        connection.execute(
            "UPDATE conversations SET updated_at = CURRENT_TIMESTAMP WHERE id = ?",
            (conversation_id,)
        )

    connection.commit()
    connection.close()
    return assistant_message_id


def get_conversation_messages(conversation_id, limit=30):
    connection = sqlite3.connect(DATABASE_PATH)
    connection.row_factory = sqlite3.Row
    records = connection.execute("""
        SELECT id, role, content FROM conversation_messages
        WHERE conversation_id = ? ORDER BY id DESC LIMIT ?
    """, (conversation_id, limit)).fetchall()
    messages = [dict(row) for row in reversed(records)]
    if messages:
        placeholders = ",".join("?" for _ in messages)
        files = connection.execute(f"""
            SELECT id, conversation_message_id, filename, content_type, LENGTH(content) AS size
            FROM generated_files WHERE conversation_message_id IN ({placeholders})
            ORDER BY id
        """, [message["id"] for message in messages]).fetchall()
        by_message = {}
        for item in files:
            by_message.setdefault(item["conversation_message_id"], []).append({
                "id": item["id"], "filename": item["filename"],
                "content_type": item["content_type"], "size": item["size"],
            })
        for message in messages:
            message["files"] = by_message.get(message["id"], [])
    connection.close()
    return messages


def save_generated_file(conversation_message_id, filename, content_type, content):
    if not conversation_message_id:
        return None
    connection = sqlite3.connect(DATABASE_PATH)
    cursor = connection.execute("""
        INSERT INTO generated_files (conversation_message_id, filename, content_type, content)
        VALUES (?, ?, ?, ?)
    """, (conversation_message_id, filename, content_type, sqlite3.Binary(content)))
    file_id = cursor.lastrowid
    connection.commit()
    connection.close()
    return file_id


def get_generated_file(file_id):
    connection = sqlite3.connect(DATABASE_PATH)
    connection.row_factory = sqlite3.Row
    row = connection.execute("""
        SELECT id, filename, content_type, content
        FROM generated_files WHERE id = ?
    """, (file_id,)).fetchone()
    connection.close()
    return dict(row) if row else None


def get_conversations():
    connection = sqlite3.connect(DATABASE_PATH)
    connection.row_factory = sqlite3.Row
    rows = connection.execute("""
        SELECT c.id, c.title, c.created_at, c.updated_at,
               (SELECT content FROM conversation_messages m
                WHERE m.conversation_id = c.id ORDER BY m.id DESC LIMIT 1) AS last_message
        FROM conversations c ORDER BY c.updated_at DESC
    """).fetchall()
    connection.close()
    return [dict(row) for row in rows]


def list_documents():
    connection = sqlite3.connect(DATABASE_PATH)
    connection.row_factory = sqlite3.Row
    rows = connection.execute("""
        SELECT d.id, d.filename, d.content_type, d.created_at,
               COUNT(c.id) AS chunks
        FROM documents d LEFT JOIN document_chunks c ON c.document_id = d.id
        GROUP BY d.id ORDER BY d.created_at DESC
    """).fetchall()
    connection.close()
    return [dict(row) for row in rows]


def save_document(filename, content_type, content, chunks):
    connection = sqlite3.connect(DATABASE_PATH)
    connection.execute("PRAGMA foreign_keys = ON")
    cursor = connection.execute(
        "INSERT INTO documents (filename, content_type, content) VALUES (?, ?, ?)",
        (filename, content_type, content)
    )
    document_id = cursor.lastrowid
    connection.executemany(
        "INSERT INTO document_chunks (document_id, chunk_index, content) VALUES (?, ?, ?)",
        [(document_id, index, chunk) for index, chunk in enumerate(chunks)]
    )
    connection.commit()
    connection.close()
    return document_id


def search_document_chunks(query, limit=5):
    connection = sqlite3.connect(DATABASE_PATH)
    rows = connection.execute("""
        SELECT c.content, d.filename, c.chunk_index
        FROM document_chunks c JOIN documents d ON d.id = c.document_id
    """).fetchall()
    connection.close()
    terms = set(__import__('re').findall(r"[\w]{3,}", query.lower()))
    if not terms:
        return []
    ranked = []
    for content, filename, chunk_index in rows:
        words = set(__import__('re').findall(r"[\w]{3,}", content.lower()))
        score = sum(1 for term in terms if term in words)
        if score:
            ranked.append((score, filename, chunk_index, content))
    ranked.sort(key=lambda row: (-row[0], row[1], row[2]))
    return [{"filename": name, "chunk_index": index, "content": content, "score": score}
            for score, name, index, content in ranked[:limit]]


def delete_document(document_id):
    connection = sqlite3.connect(DATABASE_PATH)
    connection.execute("PRAGMA foreign_keys = ON")
    cursor = connection.execute("DELETE FROM documents WHERE id = ?", (document_id,))
    connection.commit()
    deleted = cursor.rowcount > 0
    connection.close()
    return deleted


def get_history():
    connection = sqlite3.connect(DATABASE_PATH)
    connection.row_factory = sqlite3.Row

    records = connection.execute("""
        SELECT *
        FROM chat_history
        ORDER BY created_at DESC, id DESC
    """).fetchall()

    connection.close()

    return [dict(record) for record in records]


def get_prompts():
    connection = sqlite3.connect(DATABASE_PATH)
    connection.row_factory = sqlite3.Row

    records = connection.execute("""
        SELECT *
        FROM prompts
        ORDER BY updated_at DESC, id DESC
    """).fetchall()

    connection.close()

    return [dict(record) for record in records]


def create_prompt(name, content):
    connection = sqlite3.connect(DATABASE_PATH)

    cursor = connection.execute("""
        INSERT INTO prompts (name, content)
        VALUES (?, ?)
    """, (name, content))

    prompt_id = cursor.lastrowid

    connection.commit()
    connection.close()

    return prompt_id


def update_prompt(prompt_id, name, content):
    connection = sqlite3.connect(DATABASE_PATH)

    cursor = connection.execute("""
        UPDATE prompts
        SET name = ?, content = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
    """, (name, content, prompt_id))

    updated = cursor.rowcount > 0

    connection.commit()
    connection.close()

    return updated


def delete_prompt(prompt_id):
    connection = sqlite3.connect(DATABASE_PATH)

    cursor = connection.execute("""
        DELETE FROM prompts
        WHERE id = ?
    """, (prompt_id,))

    deleted = cursor.rowcount > 0

    connection.commit()
    connection.close()

    return deleted

def get_metrics():
    connection = sqlite3.connect(DATABASE_PATH)
    connection.row_factory = sqlite3.Row

    summary = connection.execute("""
        SELECT
            COUNT(*) AS total_requests,
            COALESCE(SUM(prompt_tokens), 0) AS prompt_tokens,
            COALESCE(SUM(completion_tokens), 0) AS completion_tokens,
            COALESCE(SUM(total_tokens), 0) AS total_tokens,
            SUM(cost) AS total_cost,
            AVG(latency_ms) AS avg_latency_ms,
            COALESCE(SUM(protected_count), 0) AS protected_count,
            COUNT(cost) AS requests_with_cost
        FROM chat_history
    """).fetchone()

    daily = connection.execute("""
        SELECT
            DATE(created_at) AS date,
            COUNT(*) AS requests,
            COALESCE(SUM(total_tokens), 0) AS tokens,
            SUM(cost) AS cost
        FROM chat_history
        GROUP BY DATE(created_at)
        ORDER BY date DESC
        LIMIT 30
    """).fetchall()

    models = connection.execute("""
        SELECT
            model,
            COUNT(*) AS requests,
            COALESCE(SUM(total_tokens), 0) AS tokens,
            SUM(cost) AS cost
        FROM chat_history
        GROUP BY model
        ORDER BY requests DESC
    """).fetchall()

    connection.close()

    return {
        "summary": dict(summary),
        "daily": [dict(row) for row in reversed(daily)],
        "models": [dict(row) for row in models]
    }
