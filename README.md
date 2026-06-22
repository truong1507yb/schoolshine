# SchoolShine

Monorepo khởi tạo sẵn cho:

- Frontend: Next.js 16, App Router, TypeScript
- Backend: FastAPI, Python 3.10+

## Cấu trúc

```text
.
├── apps
│   ├── api
│   │   ├── app
│   │   │   ├── api
│   │   │   ├── core
│   │   │   └── schemas
│   │   ├── pyproject.toml
│   │   └── tests
│   └── web
│       └── src
│           ├── app
│           ├── components
│           └── styles
├── .env.example
├── package.json
└── tsconfig.base.json
```

## Yêu cầu môi trường

- Node.js `>= 20.9.0`
- npm `>= 10`
- Python `>= 3.10`

## Chạy frontend

```bash
npm install
npm run dev:web
```

Frontend chạy tại `http://localhost:3000`.

## Chạy backend

```bash
cd apps/api
python -m venv .venv
source .venv/bin/activate
pip install -e .
fastapi dev app/main.py
```

Backend docs tại `http://localhost:8000/api/docs`.

## Endpoint mẫu

- `GET /api/v1/health`

## Chạy bằng Docker

Yêu cầu:

- Docker Engine
- Docker Compose Plugin

Build và chạy toàn bộ stack:

```bash
docker compose up --build -d
```

Ứng dụng sau khi chạy:

- Frontend: `http://localhost:3000`
- Backend: `http://localhost:8000`
- API docs: `http://localhost:8000/api/docs`

Dừng stack:

```bash
docker compose down
```

Triển khai hiện tại dùng:

- `apps/web/Dockerfile`: multi-stage build cho Next.js, runtime chạy từ output `standalone` để giảm kích thước image.
- `apps/api/Dockerfile`: multi-stage build cho FastAPI trên `python:3.12-slim`, chỉ copy virtualenv sang runtime image.
