# CareerPilot

**CareerPilot** is an AI-powered universal career planning and adaptive roadmap platform built with **React**, **Vite**, **Flask**, **LangGraph**, and a **dual-vector RAG** pipeline (**ChromaDB** + **FAISS**).

- **Live Web App (Vercel)**: https://career-pilot-eight-tau.vercel.app
- **Backend API (Render)**: https://careerpilot-3qw2.onrender.com

---

## Key Features

- **Multi-Agent Roadmap Generation**: Uses LangGraph and Groq LLMs (`openai/gpt-oss-120b` for reasoning, `openai/gpt-oss-20b` for fast tasks) to research roles, discover prerequisite skills, and build structured learning roadmaps.
- **Dual-Vector RAG Knowledge Base**: Combines ChromaDB and FAISS with `sentence-transformers/all-MiniLM-L6-v2` embeddings and optional Tavily/Wikipedia dynamic retrieval.
- **Closed-Loop Adaptation & AI Mentor**: Tracks task progress, runs skill gap analyses and assessments, adapts schedules, and provides a context-aware AI career mentor with RAG citations.
- **Authentication & User Data Isolation**: `bcrypt` password hashing, signed `itsdangerous` Bearer tokens with expiration, and per-user roadmap isolation in SQLite3.
- **API Rate Limiting & Security**: Thread-safe sliding-window rate limiting, proxy-aware IP extraction, and protected environment/database paths.

---

## Project Structure

```text
CareerPilot1/
├── backend/
│   ├── agents/          # LangGraph career, adaptation, mentor, and Groq LLM client
│   ├── db/              # SQLite3 persistence (users, roadmaps, versions, progress, RAG)
│   ├── engine/          # Deterministic skill DAG, gap analysis, and schedule optimizer
│   ├── rag/             # Dual-vector ChromaDB + FAISS RAG pipeline
│   ├── schemas/         # Pydantic validation schemas
│   ├── tests/           # Unit & security tests
│   ├── app.py           # Flask app, auth/rate-limit middleware, API & SPA routes
│   ├── config.py        # Environment configuration
│   ├── gunicorn.conf.py # Gunicorn config for Linux/cloud deployment
│   ├── Procfile         # Process file for PaaS deployment
│   ├── requirements.txt # Python dependencies
│   ├── serve.py         # Waitress production server for Windows (port 5000)
│   └── .env.example     # Sample environment configuration
├── frontend/
│   ├── src/
│   │   ├── components/  # Layout, Header, Sidebar, CareerForm, InteractiveRoadmap
│   │   ├── context/     # AuthContext & CareerContext
│   │   ├── pages/       # Dashboard, Login, Roadmap, SkillGraph, AIMentor, etc.
│   │   └── services/    # Axios API client with Bearer token & error handling
│   ├── package.json
│   ├── vercel.json      # Vercel SPA rewrite rules
│   └── vite.config.js
└── render.yaml          # Render Blueprint configuration
```

---

## Local Setup & Running

### 1. Backend

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

Copy `backend/.env.example` to `backend/.env` and set your keys:
- `GROQ_API_KEY` (required)
- `FLASK_SECRET_KEY` (recommended: long random string)
- `APP_AUTH_ENABLED=true`
- `TAVILY_API_KEY` (optional)

### 2. Frontend

```powershell
cd frontend
npm install
npm run build
```

### 3. Start Production Server (Windows / Port 5000)

```powershell
cd backend
.\.venv\Scripts\python.exe serve.py
```

Open `http://127.0.0.1:5000` in your browser.

For local Vite development with hot reload (`http://localhost:5173`), create `frontend/.env` with `VITE_API_URL=http://127.0.0.1:5000` and run `npm run dev` alongside `serve.py`.

---

## Running Tests

```powershell
backend\.venv\Scripts\python.exe -m unittest discover -s backend/tests -v
```

---

## Cloud Deployment

- **Backend (Render)**: Configured via `render.yaml` (`rootDir: backend`, `gunicorn -c gunicorn.conf.py app:app`, health check `/api/health`). Set `GROQ_API_KEY`, `FLASK_SECRET_KEY`, `APP_AUTH_ENABLED=true`, and `CORS_ORIGINS` (your Vercel URL).
- **Frontend (Vercel)**: Import `frontend` as a Vite project and set `VITE_API_URL` to your Render backend URL.
