"""Deterministic task router over the models available in the OpenRouter catalog."""
import time
import httpx

from app.services.openrouter import get_models

_catalog = None
_catalog_expires_at = 0

TEAM_MODEL_CANDIDATES = {
    "deepseek": ("deepseek/deepseek-v4.1-flash-1017", "deepseek/deepseek-v4.1-flash"),
    "luna": ("openai/gpt-6-luna",),
    "glm": ("z-ai/glm-5.3-flash", "z-ai/glm-5.3"),
}
TEAM_MODEL_FAMILIES = {
    "deepseek": ("deepseek/", "v4.1-flash"),
    "luna": ("openai/", "gpt-6-luna"),
    "glm": ("z-ai/", "glm-5.3"),
}


async def get_catalog_models():
    global _catalog, _catalog_expires_at
    if _catalog is None or time.monotonic() >= _catalog_expires_at:
        _catalog = await get_models()
        _catalog_expires_at = time.monotonic() + 600
    return _catalog.get("data", [])


async def choose_team_models():
    available = {item.get("id") for item in await get_catalog_models() if item.get("id")}
    selected = {}
    for role, candidates in TEAM_MODEL_CANDIDATES.items():
        model_id = next((candidate for candidate in candidates if candidate in available), None)
        if not model_id:
            # If a dated variant is listed, use the newest available model in that family.
            provider, family_name = TEAM_MODEL_FAMILIES[role]
            family_matches = sorted(item for item in available if item.startswith(provider) and family_name in item)
            model_id = family_matches[-1] if family_matches else None
        if not model_id:
            raise ValueError(f"O modelo da equipe '{role}' não está disponível no catálogo do OpenRouter.")
        selected[role] = model_id
    return selected


TASK_PREFERENCES = {
    "analysis": ("claude-sonnet", "gpt-4.1", "gemini-2.5-pro", "deepseek-v3"),
    "drafting": ("claude-sonnet", "gpt-4.1", "gemini-2.5-pro", "deepseek-v3"),
    "summary": ("gemini-2.5-flash", "claude-sonnet", "gpt-4.1-mini", "deepseek-v3"),
    "research": ("gpt-4.1", "claude-sonnet", "gemini-2.5-pro", "deepseek-v3"),
    "general": ("claude-sonnet", "gpt-4.1", "gemini-2.5-flash", "deepseek-v3"),
}


TASK_FALLBACKS = {
    "analysis": "deepseek/deepseek-v4.1-flash-1017",
    "drafting": "openai/gpt-6-luna",
    "summary": "z-ai/glm-5.3-flash",
    "research": "openai/gpt-6-luna",
    "general": "openai/gpt-6-luna",
}


def classify_task(task, message):
    if task in TASK_PREFERENCES:
        return task
    text = f"{task} {message}".lower()
    if any(word in text for word in ("resuma", "resumo", "síntese", "sumarize")):
        return "summary"
    if any(word in text for word in ("redija", "elabore", "minuta", "escreva", "draft")):
        return "drafting"
    if any(word in text for word in ("pesquise", "jurisprudência", "precedente", "pesquisa")):
        return "research"
    if any(word in text for word in ("analise", "análise", "compare", "interprete")):
        return "analysis"
    return "general"


async def choose_model(task, message=""):
    classified = classify_task(task, message)
    try:
        models = await get_catalog_models()
    except httpx.RequestError:
        # Continue to completion with a known model if the catalog endpoint is unavailable.
        return TASK_FALLBACKS[classified]
    if not models:
        return TASK_FALLBACKS[classified]
    preferences = TASK_PREFERENCES[classified]
    for preference in preferences:
        match = next((model for model in models if preference in model.get("id", "").lower()), None)
        if match:
            return match["id"]
    eligible = [model for model in models if (model.get("context_length") or 0) >= 16000]
    return (eligible or models)[0]["id"]
