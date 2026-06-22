# SchoolShine API

FastAPI backend cho SchoolShine.

## Run

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload
```

## Features

- Async FastAPI + SQLAlchemy backend
- JWT auth with access/refresh tokens
- Chat session management + WebSocket streaming
- OpenAI orchestration with `gpt-5.4` and `gpt-5.4-mini` fallback
- LlamaIndex + Chroma RAG pipeline for PDF/DOCX uploads
- Tavily-backed realtime search synthesis
