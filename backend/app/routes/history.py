
from fastapi import APIRouter, HTTPException

from app.database import get_history

router = APIRouter()


@router.get("/api/history")
async def list_history():
    try:
        return {
            "data": get_history()
        }
    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Não foi possível consultar o histórico."
        )
