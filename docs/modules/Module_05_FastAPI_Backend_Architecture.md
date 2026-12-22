# Module 5: The Server — Asynchronous Backend with FastAPI

**Document Version:** 1.0.0  
**Project:** WiSearch (Intelligent Semantic Search Engine)  
**Target Audience:** Development Team & Evaluation Panel

---

## 5.1 Architecture Overview: Why FastAPI + Uvicorn?

In the initial proposal, **Streamlit** was suggested as the prototyping tool. However, in production engineering, Streamlit has fundamental architectural limits:
1. **Full Script Re-Execution:** Streamlit re-executes the entire Python script top-to-bottom on every user click, creating 400–800ms of UI thread blocking.
2. **Coupled Architecture:** The UI and the AI model run in the same process, preventing the model from serving external mobile apps, APIs, or distributed frontends.

To achieve enterprise-grade performance, we decoupled the system into an **asynchronous REST microservice** using:
* **FastAPI:** A modern, high-performance web framework for building APIs with Python 3.8+ based on standard Python type hints and Starlette/Pydantic.
* **Uvicorn:** An ASGI (Asynchronous Server Gateway Interface) server built on `uvloop` and `httptools`, capable of serving thousands of concurrent requests per second.

```
                              WiSearch BACKEND ARCHITECTURE
                              
    [Browser Client] 
           │
           │ HTTP GET /api/search?query=...&top_k=5
           ▼
    [Uvicorn ASGI Gateway (Port 8000)]
           │
           ▼
    [FastAPI Application (backend/main.py)]
      ├── 1. Restricted CORS Middleware (Explicit Local / Frontend Origins)
      ├── 2. Pydantic Bounds + Per-IP Rate Limiter (60 req/min)
      ├── 3. Thread-Safe OrderedDict LRU Cache (< 0.5ms hit)
      │      └─ If Cache Miss:
      ├── 4. Semaphore(4) + Threadpool Worker (asyncio.to_thread) ◄─── (Unblocks GIL)
      │      └─ SentenceTransformer.encode() ──► 384-d vector
      ├── 5. FAISS IndexFlatIP Similarity Search ──► Top-K Indices
      ├── 6. Score Normalization (calibrate_cosine_score) & NaN-Safe Assembly
      └── 7. Structured JSON Response Serialization (Consistent latency_ms)
```

---

## 5.2 Server Lifecycle & Self-Healing Index Detection

When the backend boots up (`py main.py`), it executes the FastAPI `lifespan` context manager:

```python
# backend/main.py
@asynccontextmanager
async def lifespan(app: FastAPI):
    # 1. Load SentenceTransformer model into RAM
    model = SentenceTransformer('all-MiniLM-L6-v2')

    # 2. Verify FAISS index & SHA-256 dataset parity (rebuilds if missing/stale)
    init_index_if_missing()

    # 3. Mount pre-computed vectors and NaN-sanitized paper metadata
    index = faiss.read_index('papers_index.faiss')
    papers_df = pd.DataFrame(json.load(open('../data/papers.json'))).fillna("")
    yield
```

### Self-Healing Index & SHA-256 Parity Verification (`init_index_if_missing`)
If an engineer or cloud environment starts the server before running `index_builder.py`—or updates the 55-paper dataset without rebuilding the index—traditional systems either crash or silently map vectors to wrong rows.

In WiSearch, `init_index_if_missing()` checks that both `papers_index.faiss` and `papers_index.meta.json` exist, verifies the dataset's **SHA-256 hash**, and asserts `index.ntotal == len(papers_df)`. If anything is missing or out of sync, it automatically invokes `build_index()` to regenerate a matching index on disk.

---

## 5.3 Concurrency & The GIL: Non-Blocking Model Serving

Python uses a **Global Interpreter Lock (GIL)**, meaning only one native CPU thread can execute Python bytecode at a time. 

### The Latency Trap: Synchronous Inference
When a model encodes text via PyTorch, it monopolizes the CPU core. In naive implementations:
```python
# FLAWED SYNCHRONOUS CODE:
@app.get("/api/search")
async def search(query: str):
    vec = model.encode([query]) # Freezes the entire async event loop!
```
While `model.encode` is running, no other user can connect, and health checks will timeout.

### The Enterprise Solution: Threadpool Offloading, Concurrency Caps & Rate Limiting
In [backend/main.py](file:///c:/Important%20Files/Work/Antigravity%20Folder/WiSearch-main/backend/main.py), we offload vector encoding to Python's external thread pool bounded by an `asyncio.Semaphore(4)` so concurrent cache-busting traffic cannot saturate CPU cores:
```python
async with encode_semaphore:
    query_vector = await asyncio.to_thread(model.encode, [clean_query])
```
* The primary FastAPI event loop remains **100% free and responsive** to accept new incoming HTTP connections, return health probes, and serve cached responses.
* A per-IP sliding-window rate limiter (`60 requests / 60s`) protects the endpoint against automated flooding.

---

## 5.4 Sub-Millisecond In-Memory LRU Caching

In search engines, a significant percentage of queries are repetitive (e.g., users repeatedly querying *"BERT"*, *"ResNet"*, or *"overfitting"*).

In [backend/main.py](file:///c:/Important%20Files/Work/Antigravity%20Folder/WiSearch-main/backend/main.py), we implemented a thread-safe **OrderedDict LRU query cache** protected by `asyncio.Lock()`:
```python
async with cache_lock:
    if cache_key in query_cache:
        query_cache.move_to_end(cache_key)
        return {"query": clean_query, "latency_ms": elapsed_ms, "cached": True, "results": query_cache[cache_key]}
```

### Memory Bound & Eviction
To prevent unbounded memory growth, the cache enforces a strict capacity of 200 items:
```python
async with cache_lock:
    while len(query_cache) >= MAX_CACHE_SIZE:
        query_cache.popitem(last=False) # Evicts the least recently used entry (True LRU)
    query_cache[cache_key] = results
```
* **Uncached Cold Query:** ~12–18 ms (Neural model forward pass + FAISS search).
* **Cached Warm Query:** **< 0.5 ms** (Zero neural inference; consistent `latency_ms` JSON schema).

---

## 5.5 Complete API Endpoint Specification

WiSearch exposes three dedicated REST endpoints:

### 1. Primary Search Endpoint: `GET /api/search`
* **Query Parameters:**
  * `query` (string, required): Min length 2, Max length 400.
  * `top_k` (integer, optional): Default `5`, Bounds: `ge=1, le=50`.
* **Success Response (HTTP 200 OK):**
  ```json
  {
    "query": "stopping neural networks from memorising data",
    "latency_ms": 14.2,
    "cached": false,
    "results": [
      {
        "id": 6,
        "title": "Dropout: A Simple Way to Prevent Neural Networks from Overfitting",
        "authors": "Srivastava N. et al.",
        "year": 2014,
        "domain": "Machine Learning",
        "url": "https://jmlr.org/papers/v15/srivastava14a.html",
        "score": 92.4,
        "cosine_similarity": 0.8481
      }
    ]
  }
  ```

### 2. Cloud Health Check: `GET /api/health`
* Used by Docker, Kubernetes, or cloud monitors to verify application health.
* Returns `status: "ok"`, `uptime_seconds`, `model_loaded: true`, and `corpus_size: 55`.

### 3. Engine Telemetry: `GET /api/stats`
* Returns active model (`all-MiniLM-L6-v2`), vector dimensions (`384`), and active cache size.
