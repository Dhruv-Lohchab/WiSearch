import asyncio
from collections import OrderedDict, deque
from contextlib import asynccontextmanager
import json
import logging
import os
import time
from typing import Dict, List, Optional

import faiss
from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
import numpy as np
import pandas as pd
from sentence_transformers import SentenceTransformer

try:
    from index_builder import build_index, compute_dataset_hash
except ImportError:
    from backend.index_builder import build_index, compute_dataset_hash

# Configure Structured Logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger("WiSearch-API")

# Global Architecture State
MODEL_NAME = 'all-MiniLM-L6-v2'
MAX_CACHE_SIZE = 200
MAX_REQUESTS_PER_WINDOW = 60
RATE_LIMIT_WINDOW_SECONDS = 60

model: Optional[SentenceTransformer] = None
index: Optional[faiss.IndexFlatIP] = None
papers_df: Optional[pd.DataFrame] = None
query_cache: "OrderedDict[str, List[dict]]" = OrderedDict()
cache_lock = asyncio.Lock()
encode_semaphore = asyncio.Semaphore(4)
rate_limit_lock = asyncio.Lock()
rate_limit_hits: Dict[str, deque] = {}
START_TIME = time.time()

BASE_DIR = os.path.dirname(os.path.abspath(__file__))


def calibrate_cosine_score(raw_cosine: float) -> float:
    """Clamp raw cosine similarity to [-1.0, 1.0] and scale to [0.0, 100.0]."""
    clamped = max(-1.0, min(1.0, float(raw_cosine)))
    return round(((clamped + 1.0) / 2.0) * 100.0, 1)


def _resolve_data_path() -> str:
    json_path = os.path.join(BASE_DIR, '..', 'data', 'papers.json')
    if os.path.exists(json_path):
        return json_path
    return os.path.join(BASE_DIR, 'research_papers.csv')


def _load_papers_df(data_path: str) -> pd.DataFrame:
    if data_path.endswith('.json'):
        with open(data_path, 'r', encoding='utf-8') as f:
            papers_data = json.load(f)
        df = pd.DataFrame(papers_data)
    else:
        df = pd.read_csv(data_path)
    return df.fillna("")


def init_index_if_missing():
    """Verify FAISS index and metadata parity with dataset; rebuild if missing or stale."""
    global index, papers_df
    index_path = os.path.join(BASE_DIR, 'papers_index.faiss')
    meta_path = os.path.join(BASE_DIR, 'papers_index.meta.json')
    data_path = _resolve_data_path()

    if not os.path.exists(data_path):
        logger.warning(f"Dataset not found at {data_path}.")
        return

    papers_df = _load_papers_df(data_path)
    expected_count = len(papers_df)
    expected_hash = compute_dataset_hash(data_path)

    needs_rebuild = True
    if os.path.exists(index_path) and os.path.exists(meta_path):
        try:
            with open(meta_path, 'r', encoding='utf-8') as f:
                meta = json.load(f)
            candidate_index = faiss.read_index(index_path)
            if (
                meta.get("sha256") == expected_hash
                and candidate_index.ntotal == expected_count
                and meta.get("count") == expected_count
            ):
                index = candidate_index
                needs_rebuild = False
            else:
                logger.warning(
                    "FAISS index/metadata out of sync with dataset "
                    f"(meta_count={meta.get('count')}, ntotal={candidate_index.ntotal}, "
                    f"dataset_count={expected_count}). Rebuilding index..."
                )
        except Exception as e:
            logger.warning(f"Failed to verify existing FAISS index/metadata ({e}). Rebuilding...")
    else:
        logger.info("FAISS index or metadata missing. Initiating on-the-fly index generation...")

    if needs_rebuild:
        try:
            if build_index() and os.path.exists(index_path):
                index = faiss.read_index(index_path)
        except Exception as e:
            logger.error(f"Failed to auto-build FAISS index: {e}")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    global model
    logger.info("Initializing WiSearch Semantic Engine...")

    # 1. Load Embedding Model
    logger.info(f"Loading SentenceTransformer: {MODEL_NAME}")
    model = SentenceTransformer(MODEL_NAME)

    # 2. Verify / Build / Load Index and Sanitized Corpus
    init_index_if_missing()

    if index is not None and papers_df is not None:
        logger.info(
            f"Engine ready: {len(papers_df)} papers indexed, "
            f"dimension={index.d}, total_vectors={index.ntotal}"
        )
    else:
        logger.warning("FAISS index or dataset could not be initialized.")

    yield


app = FastAPI(
    title="WiSearch Enterprise Semantic API",
    version="1.0.0",
    description="High-performance asynchronous vector retrieval service backed by Sentence-Transformers and FAISS.",
    lifespan=lifespan,
)

# CORS Configuration (explicit trusted local origins + optional FRONTEND_ORIGIN)
_allowed_origins = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]
_extra_origin = os.getenv("FRONTEND_ORIGIN", "").strip()
if _extra_origin and _extra_origin not in _allowed_origins:
    _allowed_origins.append(_extra_origin)

app.add_middleware(
    CORSMiddleware,
    allow_origins=_allowed_origins,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health_check():
    """Kubernetes / Cloud Readiness & Liveness Probe."""
    is_ready = model is not None and index is not None and papers_df is not None
    return {
        "status": "ok" if is_ready else "degraded",
        "service": "WiSearch Semantic Engine",
        "uptime_seconds": round(time.time() - START_TIME, 2),
        "model_loaded": model is not None,
        "index_ready": index is not None,
        "corpus_size": len(papers_df) if papers_df is not None else 0
    }


@app.get("/api/stats")
def get_stats():
    """Returns technical metadata for auditing and benchmarks."""
    return {
        "model": MODEL_NAME,
        "dimensions": index.d if index else 384,
        "total_documents": len(papers_df) if papers_df is not None else 0,
        "index_type": "IndexFlatIP (Cosine Similarity via L2 Normalization)",
        "cached_queries_count": len(query_cache)
    }


@app.get("/api/search")
async def search_papers(
    request: Request,
    query: str = Query(..., description="Search query string"),
    top_k: int = Query(5, ge=1, le=50, description="Top-k documents to return")
):
    """
    Asynchronous semantic search endpoint.
    Performs L2-normalized vector embedding and cosine distance retrieval in FAISS.
    """
    # Per-IP sliding-window rate limit (bypassed for missing client or Starlette TestClient)
    client_host = request.client.host if request.client else None
    if client_host and client_host != "testclient":
        now = time.monotonic()
        cutoff = now - RATE_LIMIT_WINDOW_SECONDS
        async with rate_limit_lock:
            timestamps = rate_limit_hits.setdefault(client_host, deque())
            while timestamps and timestamps[0] <= cutoff:
                timestamps.popleft()
            if len(timestamps) >= MAX_REQUESTS_PER_WINDOW:
                raise HTTPException(
                    status_code=429,
                    detail="Rate limit exceeded. Maximum 60 search requests per 60 seconds."
                )
            timestamps.append(now)

    clean_query = query.strip()
    if len(clean_query) < 2 or len(clean_query) > 400:
        raise HTTPException(
            status_code=422,
            detail="Trimmed query length must be between 2 and 400 characters."
        )

    if model is None or index is None or papers_df is None:
        raise HTTPException(status_code=503, detail="Search engine initializing or index missing.")

    start_t = time.perf_counter()
    cache_key = f"{clean_query.lower()}:{top_k}"

    cached_results: Optional[List[dict]] = None
    async with cache_lock:
        if cache_key in query_cache:
            query_cache.move_to_end(cache_key)
            cached_results = query_cache[cache_key]

    if cached_results is not None:
        elapsed_ms = round((time.perf_counter() - start_t) * 1000, 2)
        logger.info(f"Cache hit for query: '{clean_query}' | Latency: {elapsed_ms}ms")
        return {
            "query": clean_query,
            "latency_ms": elapsed_ms,
            "cached": True,
            "results": cached_results,
        }

    # 1. Bounded Non-blocking Async Vector Encoding
    async with encode_semaphore:
        query_vector = await asyncio.to_thread(model.encode, [clean_query])
    query_vector = np.array(query_vector, dtype="float32")

    # 2. L2 Normalization for Cosine Similarity
    faiss.normalize_L2(query_vector)

    # 3. Vector Similarity Retrieval in FAISS
    effective_k = min(top_k, index.ntotal)
    distances, indices = index.search(query_vector, effective_k)

    results = []
    for i, idx in enumerate(indices[0]):
        if idx != -1 and idx < len(papers_df):
            paper_data = papers_df.iloc[idx].to_dict()

            raw_cosine = float(distances[0][i])
            paper_data["score"] = calibrate_cosine_score(raw_cosine)
            paper_data["cosine_similarity"] = round(raw_cosine, 4)
            results.append(paper_data)

    elapsed_ms = round((time.perf_counter() - start_t) * 1000, 2)
    logger.info(f"Query: '{clean_query}' | Retrieved: {len(results)} | Latency: {elapsed_ms}ms")

    # Update true LRU cache under lock
    async with cache_lock:
        if cache_key in query_cache:
            query_cache.move_to_end(cache_key)
        else:
            while len(query_cache) >= MAX_CACHE_SIZE:
                query_cache.popitem(last=False)
        query_cache[cache_key] = results

    return {
        "query": clean_query,
        "latency_ms": elapsed_ms,
        "cached": False,
        "results": results
    }


if __name__ == "__main__":
    import uvicorn
    host = os.getenv("WISEARCH_HOST", "127.0.0.1")
    port = int(os.getenv("WISEARCH_PORT", "8000"))
    uvicorn.run(
        "main:app",
        host=host,
        port=port,
        reload=(os.getenv("WISEARCH_DEV") == "1"),
    )
