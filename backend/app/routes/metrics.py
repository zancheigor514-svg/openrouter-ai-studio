
from fastapi import APIRouter, HTTPException

from app.database import get_metrics

router = APIRouter()


@router.get("/api/metrics")
async def metrics():
    try:
        return get_metrics()

    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Não foi possível consultar as métricas."
        )
