import httpx

from app.config import OPENROUTER_API_KEY, OPENROUTER_BASE_URL


async def get_models():
    headers = {
        "Authorization": f"Bearer {OPENROUTER_API_KEY}",
        "Content-Type": "application/json",
        "X-Title": "OpenRouter AI Studio",
    }

    async with httpx.AsyncClient(timeout=30) as client:
        response = await client.get(
            f"{OPENROUTER_BASE_URL}/models",
            headers=headers,
        )

        response.raise_for_status()
        return response.json()