from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routes.models import router as models_router

from app.routes.chat import router as chat_router

from app.database import initialize_database

from app.routes.history import router as history_router

from app.routes.prompts import router as prompts_router

from app.routes.metrics import router as metrics_router
from app.routes.knowledge import router as knowledge_router
from app.routes.files import router as files_router

app = FastAPI(
    title="OpenRouter AI Studio API",
    description="Backend da plataforma de inteligência artificial",
    version="1.0.0"
)

@app.on_event("startup")
async def startup_event():
    initialize_database()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(models_router)

app.include_router(chat_router)

app.include_router(history_router)

app.include_router(prompts_router)

app.include_router(metrics_router)

app.include_router(knowledge_router)

app.include_router(files_router)

@app.get("/")
def home():
    return {
        "application": "OpenRouter AI Studio",
        "status": "online",
        "message": "Backend funcionando!"
    }


@app.get("/health")
def health():
    return {"status": "healthy"}
