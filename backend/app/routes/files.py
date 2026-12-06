from urllib.parse import quote

from fastapi import APIRouter, HTTPException
from fastapi.responses import Response

from app.database import get_generated_file

router = APIRouter()


@router.get("/api/files/{file_id}")
async def download_generated_file(file_id: int):
    item = get_generated_file(file_id)
    if not item:
        raise HTTPException(status_code=404, detail="O arquivo solicitado não existe mais.")
    return Response(
        content=item["content"],
        media_type=item["content_type"],
        headers={
            "Content-Disposition": f"attachment; filename*=UTF-8''{quote(item['filename'])}",
            "Cache-Control": "private, no-store",
        },
    )
