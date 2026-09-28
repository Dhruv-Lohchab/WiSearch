import asyncio
import json
import logging
import os
import time
from typing import Dict, List, Optional

import faiss
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
import numpy as np
import pandas as pd
from sentence_transformers import SentenceTransformer

# Configure Structured Logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger("WiSearch-API")

app = FastAPI(
    title="WiSearch Enterprise Semantic API",
    version="1.0.0",
    description="High-performance asynchronous vector retrieval service backed by Sentence-Transformers and FAISS."
)

# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global Architecture State
MODEL_NAME = 'all-MiniLM-L6-v2'
model: Optional[SentenceTransformer] = None
index: Optional[faiss.IndexFlatIP] = None
papers_df: Optional[pd.DataFrame] = None
query_cache: Dict[str, List[dict]] = {}
START_TIME = time.time()

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

def init_index_if_missing():
    """Auto-generates FAISS index if not present on startup."""
    global index, papers_df
    index_path = os.path.join(BASE_DIR, 'papers_index.faiss')
    data_path = os.path.join(BASE_DIR, '..', 'data', 'papers.json')
    if not os.path.exists(data_path):
        data_path = os.path.join(BASE_DIR, 'research_papers.csv')

    if not os.path.exists(index_path) and os.path.exists(data_path):
        logger.info("FAISS index not found. Initiating on-the-fly index generation...")
        try:
            from index_builder import build_index
            build_index()
        except Exception as e:
            logger.error(f"Failed to auto-build FAISS index: {e}")

@app.on_event("startup")
async def startup_event():
    global model, index, papers_df
    logger.info("Initializing WiSearch Semantic Engine...")
    
    # 1. Load Embedding Model
    logger.info(f"Loading SentenceTransformer: {MODEL_NAME}")
    model = SentenceTransformer(MODEL_NAME)
    
    # 2. Check / Build Index
    init_index_if_missing()
    
    index_path = os.path.join(BASE_DIR, 'papers_index.faiss')
    data_path = os.path.join(BASE_DIR, '..', 'data', 'papers.json')
    if not os.path.exists(data_path):
        data_path = os.path.join(BASE_DIR, 'research_papers.csv')
        
    if os.path.exists(index_path) and os.path.exists(data_path):
        logger.info(f"Loading FAISS index from {index_path}...")
        index = faiss.read_index(index_path)
        
        if data_path.endswith('.json'):
            with open(data_path, 'r', encoding='utf-8') as f:
                papers_data = json.load(f)
            papers_df = pd.DataFrame(papers_data)
        else:
            papers_df = pd.read_csv(data_path)
            
        logger.info(f"Engine ready: {len(papers_df)} papers indexed, dimension={index.d}, total_vectors={index.ntotal}")
    else:
        logger.warning("FAISS index or dataset could not be initialized.")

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
    query: str = Query(..., min_length=2, max_length=400, description="Search query string"),
    top_k: int = Query(5, ge=1, le=50, description="Top-k documents to return")
):
    """
    Asynchronous semantic search endpoint.
    Performs L2-normalized vector embedding and cosine distance retrieval in FAISS.
    """
    clean_query = query.strip()
    if not clean_query:
        raise HTTPException(status_code=400, detail="Query cannot be empty or solely whitespace.")

    if model is None or index is None or papers_df is None:
        raise HTTPException(status_code=503, detail="Search engine initializing or index missing.")

    cache_key = f"{clean_query.lower()}:{top_k}"
    if cache_key in query_cache:
        logger.info(f"Cache hit for query: '{clean_query}'")
        return {"query": clean_query, "cached": True, "results": query_cache[cache_key]}

    start_t = time.perf_counter()

    # 1. Non-blocking Async Vector Encoding (offloaded to threadpool to avoid GIL blocking)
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
            
            # Precise mathematical cosine similarity mapping [-1.0, 1.0] -> [0.0, 100.0]
            raw_cosine = float(distances[0][i])
            clamped_cosine = max(-1.0, min(1.0, raw_cosine))
            calibrated_score = round(((clamped_cosine + 1.0) / 2.0) * 100.0, 1)

            paper_data["score"] = calibrated_score
            paper_data["cosine_similarity"] = round(raw_cosine, 4)
            results.append(paper_data)

    elapsed_ms = round((time.perf_counter() - start_t) * 1000, 2)
    logger.info(f"Query: '{clean_query}' | Retrieved: {len(results)} | Latency: {elapsed_ms}ms")

    # Update LRU in-memory cache (limit to 200 items)
    if len(query_cache) > 200:
        query_cache.pop(next(iter(query_cache)))
    query_cache[cache_key] = results

    return {
        "query": clean_query,
        "latency_ms": elapsed_ms,
        "cached": False,
        "results": results
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
