from fastapi import APIRouter, HTTPException
import httpx

from app.services.openrouter import get_models

router = APIRouter()


@router.get("/api/models")
async def list_models():
    try:
        return await get_models()
    except httpx.HTTPStatusError as error:
        raise HTTPException(
            status_code=502,
            detail=f"OpenRouter model catalog returned HTTP {error.response.status_code}. Check API key and permissions.",
        )
    except httpx.RequestError as error:
        raise HTTPException(
            status_code=502,
            detail=f"Backend could not connect to OpenRouter ({type(error).__name__}). Check internet, OPENROUTER_BASE_URL, and proxy settings.",
        )
