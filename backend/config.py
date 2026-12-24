import os
import secrets
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
FRONTEND_DIST_DIR = BASE_DIR.parent / "frontend" / "dist"
load_dotenv(BASE_DIR / ".env")

GROQ_API_KEY = os.environ.get("GROQ_API_KEY", "")
GROQ_REASONING_MODEL = os.environ.get("GROQ_REASONING_MODEL", "openai/gpt-oss-120b")
GROQ_FAST_MODEL = os.environ.get("GROQ_FAST_MODEL", "openai/gpt-oss-20b")

GROQ_FAST_MAX_TOKENS = max(512, min(16384, int(os.environ.get("GROQ_FAST_MAX_TOKENS", "4096"))))
GROQ_REASONING_MAX_TOKENS = max(1024, min(32768, int(os.environ.get("GROQ_REASONING_MAX_TOKENS", "8192"))))
GROQ_PHASE_MAX_TOKENS = max(512, min(16384, int(os.environ.get("GROQ_PHASE_MAX_TOKENS", "4096"))))
_raw_effort = os.environ.get("GROQ_DEFAULT_REASONING_EFFORT", "low").strip().lower()
GROQ_DEFAULT_REASONING_EFFORT = _raw_effort if _raw_effort in {"low", "medium", "high"} else "low"
GROQ_MAX_GENERATION_RETRIES = max(0, min(5, int(os.environ.get("GROQ_MAX_GENERATION_RETRIES", "2"))))

ROADMAP_MODULAR_GENERATION = os.environ.get("ROADMAP_MODULAR_GENERATION", "true").strip().lower() in {"1", "true", "yes"}
ROADMAP_STRICT_VALIDATION = os.environ.get("ROADMAP_STRICT_VALIDATION", "true").strip().lower() in {"1", "true", "yes"}

EMBEDDING_MODEL_NAME = os.environ.get(
    "EMBEDDING_MODEL_NAME", "sentence-transformers/all-MiniLM-L6-v2"
)

SQLITE_DB_PATH = Path(
    os.environ.get("SQLITE_DB_PATH", str(BASE_DIR / "careerpilot.db"))
)
CHROMA_PERSIST_DIR = Path(
    os.environ.get("CHROMA_PERSIST_DIR", str(BASE_DIR / "chromadb"))
)
FAISS_INDEX_DIR = Path(
    os.environ.get("FAISS_INDEX_DIR", str(BASE_DIR / "faiss_index"))
)

TAVILY_API_KEY = os.environ.get("TAVILY_API_KEY", "")
RAG_SEARCH_PROVIDER = os.environ.get("RAG_SEARCH_PROVIDER", "auto").lower()
RAG_CACHE_TTL_DAYS = int(os.environ.get("RAG_CACHE_TTL_DAYS", "30"))
RAG_MIN_LOCAL_HITS = int(os.environ.get("RAG_MIN_LOCAL_HITS", "2"))
RAG_MIN_SIMILARITY = float(os.environ.get("RAG_MIN_SIMILARITY", "0.35"))
RAG_ENABLE_WEB_FALLBACK = os.environ.get("RAG_ENABLE_WEB_FALLBACK", "true").strip().lower() in {"1", "true", "yes"}

DEFAULT_CORS_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]
extra_origins = [
    origin.strip()
    for origin in os.environ.get("CORS_ORIGINS", "").split(",")
    if origin.strip()
]
CORS_ORIGINS = list(dict.fromkeys([*DEFAULT_CORS_ORIGINS, *extra_origins]))

FLASK_SECRET_KEY = os.environ.get("FLASK_SECRET_KEY") or secrets.token_hex(32)
APP_AUTH_ENABLED = os.environ.get("APP_AUTH_ENABLED", "true").strip().lower() in {"1", "true", "yes"}
APP_AUTH_USER = os.environ.get("APP_AUTH_USER", "careerpilot").strip()
APP_AUTH_PASSWORD = os.environ.get("APP_AUTH_PASSWORD", "")
TOKEN_EXPIRES_SECONDS = max(300, int(os.environ.get("TOKEN_EXPIRES_SECONDS", "86400")))

RATE_LIMIT_GENERAL_PER_MIN = max(10, int(os.environ.get("RATE_LIMIT_GENERAL_PER_MIN", "60")))
RATE_LIMIT_EXPENSIVE_PER_MIN = max(1, int(os.environ.get("RATE_LIMIT_EXPENSIVE_PER_MIN", "10")))
