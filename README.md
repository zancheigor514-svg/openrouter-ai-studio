# OpenRouter AI Studio — Assistente Jurídico

Assistente jurídico experimental com chat individual e modo Equipe, consulta RAG a documentos locais, histórico, métricas de consumo e anexos DOCX gerados em respostas de redação.

## Requisitos

- Python 3.10 ou posterior
- Node.js LTS e npm
- Chave de API do OpenRouter

## Backend

No PowerShell, na pasta do projeto:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
```

Edite `backend/.env` e configure `OPENROUTER_API_KEY`. Depois inicie a API:

```powershell
python -m uvicorn app.main:app --reload
```

A documentação interativa da API fica em `http://localhost:8000/docs`.

## Frontend

Em outro terminal:

```powershell
cd frontend
npm install
npm run dev
```

Abra o endereço indicado pelo Vite, normalmente `http://localhost:5173`.

## Dados locais

O histórico, conversas e documentos enviados ficam no SQLite em `backend/app/history.db`. Esse banco e o arquivo `backend/.env` são locais e estão excluídos do Git. Documentos enviados podem conter dados confidenciais; revise o conteúdo antes de compartilhar respostas ou arquivos gerados.

O RAG atual usa busca lexical sobre trechos dos documentos; PDFs digitalizados sem camada de texto não passam por OCR.
