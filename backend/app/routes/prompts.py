
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from app.database import (
    get_prompts,
    create_prompt,
    update_prompt,
    delete_prompt
)

router = APIRouter()


class PromptRequest(BaseModel):
    name: str
    content: str


@router.get("/api/prompts")
async def list_prompts():
    return {
        "data": get_prompts()
    }


@router.post("/api/prompts")
async def add_prompt(request: PromptRequest):
    if not request.name.strip() or not request.content.strip():
        raise HTTPException(
            status_code=400,
            detail="Nome e conteúdo são obrigatórios."
        )

    prompt_id = create_prompt(
        request.name.strip(),
        request.content.strip()
    )

    return {
        "message": "Prompt criado com sucesso!",
        "id": prompt_id
    }


@router.put("/api/prompts/{prompt_id}")
async def edit_prompt(prompt_id: int, request: PromptRequest):
    if not request.name.strip() or not request.content.strip():
        raise HTTPException(
            status_code=400,
            detail="Nome e conteúdo são obrigatórios."
        )

    updated = update_prompt(
        prompt_id,
        request.name.strip(),
        request.content.strip()
    )

    if not updated:
        raise HTTPException(
            status_code=404,
            detail="Prompt não encontrado."
        )

    return {
        "message": "Prompt atualizado com sucesso!"
    }


@router.delete("/api/prompts/{prompt_id}")
async def remove_prompt(prompt_id: int):
    deleted = delete_prompt(prompt_id)

    if not deleted:
        raise HTTPException(
            status_code=404,
            detail="Prompt não encontrado."
        )

    return {
        "message": "Prompt excluído com sucesso!"
    }
