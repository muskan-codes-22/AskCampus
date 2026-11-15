import os
from pathlib import Path
import torch
from dotenv import load_dotenv

# BASE_DIR points to backend/
BASE_DIR = Path(__file__).resolve().parent.parent

# Load .env from backend/ or project root
load_dotenv(BASE_DIR / ".env", override=True)
load_dotenv(BASE_DIR.parent / ".env", override=True)

SUPABASE_URL = os.getenv("SUPABASE_URL", "").strip()
if SUPABASE_URL and not SUPABASE_URL.startswith("http"):
    SUPABASE_URL = f"https://{SUPABASE_URL}.supabase.co"
SUPABASE_ANON_KEY = os.getenv("SUPABASE_ANON_KEY", "").strip()
SUPABASE_SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "").strip()
SUPABASE_STORAGE_BUCKET = os.getenv("SUPABASE_STORAGE_BUCKET", "course-documents").strip()
ALLOWED_EMAIL_DOMAIN = os.getenv("ALLOWED_EMAIL_DOMAIN", "college.edu").strip()

_data_raw = os.getenv("DATA_DIR", "data")
DATA_DIR = Path(_data_raw) if Path(_data_raw).is_absolute() else (BASE_DIR / _data_raw).resolve()
_chroma_raw = os.getenv("CHROMA_DIR", "chroma_db")
CHROMA_DIR = Path(_chroma_raw) if Path(_chroma_raw).is_absolute() else (BASE_DIR / _chroma_raw).resolve()
COLLECTION_NAME = os.getenv("COLLECTION_NAME", "pdf_knowledge_base")

EMBEDDING_MODEL = os.getenv(
    "EMBEDDING_MODEL", "sentence-transformers/all-MiniLM-L6-v2"
)
NVIDIA_MODEL = os.getenv(
    "NVIDIA_MODEL", "meta/llama-3.1-8b-instruct"
)
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.5-flash")
GROQ_MODEL = os.getenv("GROQ_MODEL", "openai/gpt-oss-120b")
GROK_MODEL = os.getenv("GROK_MODEL", "grok-2-latest")

CHUNK_SIZE = int(os.getenv("CHUNK_SIZE", "1200"))
CHUNK_OVERLAP = int(os.getenv("CHUNK_OVERLAP", "150"))
VECTOR_TOP_K = int(os.getenv("VECTOR_TOP_K", "60"))
BM25_TOP_K = int(os.getenv("BM25_TOP_K", "80"))
FINAL_TOP_K = int(os.getenv("FINAL_TOP_K", "15"))
RRF_K = int(os.getenv("RRF_K", "60"))
MAX_CONTEXT_CHARS = int(os.getenv("MAX_CONTEXT_CHARS", "25000"))

DATA_DIR.mkdir(parents=True, exist_ok=True)
CHROMA_DIR.mkdir(parents=True, exist_ok=True)


import json

def choose_embedding_device() -> str:
    """
    Select computation device for embeddings:
    1. Checks config.json ('device': 'cpu' or 'gpu' / 'cuda')
    2. Checks EMBEDDING_DEVICE in .env
    3. Auto-detects torch.cuda.is_available()
    """
    # 1. Check config.json in project root or backend
    for path in (BASE_DIR.parent / "config.json", BASE_DIR / "config.json"):
        if path.is_file():
            try:
                with open(path, "r", encoding="utf-8") as f:
                    cfg = json.load(f)
                    val = str(cfg.get("device", "")).strip().lower()
                    if val in {"gpu", "cuda"}:
                        return "cuda"
                    if val == "cpu":
                        return "cpu"
            except Exception as e:
                print(f"[config] Warning reading {path.name}: {e}")

    # 2. Check .env override
    override = os.getenv("EMBEDDING_DEVICE", "").strip().lower()
    if override in {"gpu", "cuda"}:
        return "cuda"
    if override == "cpu":
        return "cpu"

    # 3. Auto-detect CUDA
    try:
        if torch.cuda.is_available():
            return "cuda"
    except Exception:
        pass
    return "cpu"
