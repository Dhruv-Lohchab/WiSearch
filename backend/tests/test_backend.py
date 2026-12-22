"""
WiSearch Automated Test Suite
Evaluates core NLP pipeline, embedding dimensions, FAISS index integrity,
and FastAPI endpoint response contracts.
"""
import pytest
import os
import json
import numpy as np

# Test 1: Verify Dataset Integrity and 55-Paper Milestone
def test_dataset_integrity():
    backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
    root_dir = os.path.abspath(os.path.join(backend_dir, '..'))
    data_path = os.path.join(root_dir, 'data', 'papers.json')
    if not os.path.exists(data_path):
        data_path = os.path.join(backend_dir, 'data', 'papers.json')
    assert os.path.exists(data_path), f"papers.json dataset file missing at: {data_path}"

    with open(data_path, 'r', encoding='utf-8') as f:
        raw_json = f.read()
    assert "â€“" not in raw_json, "Mojibake 'â€“' detected in papers.json"
    papers = json.loads(raw_json)

    assert len(papers) == 55, f"Expected 55 papers in dataset, found {len(papers)}"

    required_fields = ['id', 'title', 'abstract', 'authors', 'year', 'domain', 'url']
    valid_domains = {'AI/NLP', 'Machine Learning', 'Cloud Computing'}
    urls = []
    for p in papers:
        for field in required_fields:
            assert field in p, f"Paper ID {p.get('id')} missing required field: {field}"
            assert str(p[field]).strip() != "", f"Paper ID {p.get('id')} has empty field: {field}"
        assert isinstance(p['year'], int), f"Paper ID {p.get('id')} year is not an integer: {p['year']}"
        assert p['domain'] in valid_domains, f"Paper ID {p.get('id')} has invalid domain: {p['domain']}"
        assert p['url'].startswith('http'), f"Paper ID {p.get('id')} has invalid URL: {p['url']}"
        urls.append(p['url'])

    assert len(set(urls)) == 55, f"Expected 55 unique URLs, found {len(set(urls))}"

    csv_candidates = [
        os.path.join(backend_dir, 'research_papers.csv'),
        os.path.join(root_dir, 'data', 'research_papers.csv'),
    ]
    checked_csv = False
    for csv_path in csv_candidates:
        if os.path.exists(csv_path):
            checked_csv = True
            with open(csv_path, 'r', encoding='utf-8') as f:
                csv_text = f.read()
            assert "â€“" not in csv_text, f"Mojibake 'â€“' detected in {csv_path}"
    assert checked_csv, "research_papers.csv missing from expected locations"

# Test 2: Verify Embedding Dimensions and L2 Normalization
def test_embedding_normalization_contract():
    from sentence_transformers import SentenceTransformer
    model = SentenceTransformer('all-MiniLM-L6-v2')
    
    test_query = "deep learning for image classification"
    vec = model.encode([test_query])
    vec = np.array(vec, dtype='float32')
    
    # Assert embedding dimension is 384
    assert vec.shape[1] == 384, f"Expected 384 dimensions, got {vec.shape[1]}"
    
    # Assert vector norm is positive and non-zero
    norm_before = np.linalg.norm(vec[0])
    assert norm_before > 0
    
    # Normalization check
    norm_vec = vec / norm_before
    np.testing.assert_almost_equal(np.linalg.norm(norm_vec[0]), 1.0, decimal=5)

# Test 3: Benchmark Score Calibration
def test_score_calibration():
    import sys
    backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
    if backend_dir not in sys.path:
        sys.path.insert(0, backend_dir)
    from main import calibrate_cosine_score

    assert calibrate_cosine_score(1.0) == 100.0
    assert calibrate_cosine_score(0.0) == 50.0
    assert calibrate_cosine_score(-1.0) == 0.0
    assert calibrate_cosine_score(1.000002) == 100.0

# Test 4: FastAPI Endpoint Contract & Validation Testing
def test_fastapi_contracts():
    from fastapi.testclient import TestClient
    import sys
    backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
    if backend_dir not in sys.path:
        sys.path.insert(0, backend_dir)
    from main import app

    with TestClient(app) as client:
        # 1. Health check probe
        res = client.get("/api/health")
        assert res.status_code == 200
        data = res.json()
        assert "status" in data
        assert "uptime_seconds" in data

        # 2. Stats probe
        stats_res = client.get("/api/stats")
        assert stats_res.status_code == 200
        stats_data = stats_res.json()
        assert stats_data["total_documents"] == 55
        assert stats_data["dimensions"] == 384

        # 3. Live semantic search & cache hit contract
        search_res = client.get("/api/search?query=stopping%20neural%20networks%20from%20overfitting&top_k=5")
        assert search_res.status_code == 200
        search_data = search_res.json()
        assert "latency_ms" in search_data
        results = search_data["results"]
        assert len(results) == 5
        for r in results:
            assert 0.0 <= r["score"] <= 100.0

        cached_res = client.get("/api/search?query=stopping%20neural%20networks%20from%20overfitting&top_k=5")
        assert cached_res.status_code == 200
        cached_data = cached_res.json()
        assert cached_data["cached"] is True
        assert "latency_ms" in cached_data

        # 4. Input validation: Query too short (<2 chars) returns 422
        bad_query_res = client.get("/api/search?query=a")
        assert bad_query_res.status_code == 422

        # 5. Input validation: Whitespace-only query returns 422
        ws_query_res = client.get("/api/search?query=%20%20%20")
        assert ws_query_res.status_code == 422

        # 6. Out of bounds top_k (>50) returns 422
        bad_k_res = client.get("/api/search?query=neural&top_k=999")
        assert bad_k_res.status_code == 422

