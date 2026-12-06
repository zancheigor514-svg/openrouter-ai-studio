import io
import re
import uuid

from fastapi import APIRouter, File, HTTPException, UploadFile

from app.database import (
    delete_document, get_conversation_messages, get_conversations,
    list_documents, save_document, search_document_chunks,
)

router = APIRouter()
MAX_UPLOAD_BYTES = 25 * 1024 * 1024
MAX_TEXT_CHARS = 5_000_000
ALLOWED_EXTENSIONS = {".txt", ".md", ".pdf"}


def split_chunks(text, size=1200, overlap=180):
    text = re.sub(r"\s+", " ", text).strip()
    if not text:
        return []
    chunks = []
    start = 0
    while start < len(text):
        end = min(start + size, len(text))
        if end < len(text):
            boundary = text.rfind(" ", start + size // 2, end)
            if boundary > start:
                end = boundary
        chunks.append(text[start:end].strip())
        if end >= len(text):
            break
        start = max(end - overlap, start + 1)
    return chunks


@router.post("/api/documents")
async def upload_document(file: UploadFile = File(...)):
    filename = (file.filename or "").replace("\\", "/").split("/")[-1]
    extension = "." + filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
    if extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(415, "Formato não suportado. Envie PDF, TXT ou Markdown.")
    raw = await file.read(MAX_UPLOAD_BYTES + 1)
    if len(raw) > MAX_UPLOAD_BYTES:
        raise HTTPException(413, "O arquivo excede o limite de 25 MB.")
    try:
        if extension == ".pdf":
            try:
                from pypdf import PdfReader
            except ImportError:
                raise HTTPException(503, "Instale a dependência pypdf para processar PDFs.")
            reader = PdfReader(io.BytesIO(raw))
            if len(reader.pages) > 1000:
                raise HTTPException(413, "O PDF excede o limite de 1.000 páginas.")
            content = "\n".join(page.extract_text() or "" for page in reader.pages)
        else:
            content = raw.decode("utf-8-sig")
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(422, "Não foi possível ler o arquivo. Verifique se não está corrompido.")
    if not content.strip():
        raise HTTPException(422, "O arquivo não contém texto extraível.")
    if len(content) > MAX_TEXT_CHARS:
        raise HTTPException(413, "O documento extraído excede o limite de 5 milhões de caracteres.")
    chunks = split_chunks(content)
    document_id = save_document(filename[:255], file.content_type or "application/octet-stream", content, chunks)
    return {"id": document_id, "filename": filename, "chunks": len(chunks)}


@router.get("/api/documents")
async def documents():
    return {"data": list_documents()}


@router.delete("/api/documents/{document_id}")
async def remove_document(document_id: int):
    if not delete_document(document_id):
        raise HTTPException(404, "Documento não encontrado.")
    return {"deleted": True}


@router.get("/api/conversations")
async def conversations():
    return {"data": get_conversations()}


@router.post("/api/conversations")
async def new_conversation():
    return {"id": str(uuid.uuid4()), "title": "Nova conversa"}


@router.get("/api/conversations/{conversation_id}/messages")
async def conversation_messages(conversation_id: str):
    return {"data": get_conversation_messages(conversation_id, limit=100)}


@router.get("/api/knowledge/search")
async def knowledge_search(q: str):
    return {"data": search_document_chunks(q)}
