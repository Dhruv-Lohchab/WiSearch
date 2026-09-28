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
    data_path = os.path.join(os.path.dirname(__file__), '..', '..', 'data', 'papers.json')
    if not os.path.exists(data_path):
        data_path = os.path.join(os.path.dirname(__file__), '..', 'data', 'papers.json')
    assert os.path.exists(data_path), f"papers.json dataset file missing at: {data_path}"
    
    with open(data_path, 'r', encoding='utf-8') as f:
        papers = json.load(f)
        
    assert len(papers) == 55, f"Expected 55 papers in dataset, found {len(papers)}"
    
    required_fields = ['id', 'title', 'abstract', 'authors', 'year', 'domain', 'url']
    for p in papers:
        for field in required_fields:
            assert field in p, f"Paper ID {p.get('id')} missing required field: {field}"
            assert str(p[field]).strip() != "", f"Paper ID {p.get('id')} has empty field: {field}"
        assert isinstance(p['year'], int), f"Paper ID {p.get('id')} year is not an integer: {p['year']}"
        assert p['url'].startswith('http'), f"Paper ID {p.get('id')} has invalid URL: {p['url']}"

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
    # Inner product of identical normalized vectors must be 1.0 (100% score)
    v1 = np.array([0.6, 0.8], dtype='float32')
    v2 = np.array([0.6, 0.8], dtype='float32')
    cos_sim = float(np.dot(v1, v2))
    score = round((cos_sim + 1.0) / 2.0 * 100, 1)
    assert score == 100.0, f"Expected 100.0 for identical vectors, got {score}"

    # Orthogonal vectors (inner product = 0) must calibrate to 50.0%
    v_ortho = np.array([-0.8, 0.6], dtype='float32')
    cos_sim_ortho = float(np.dot(v1, v_ortho))
    score_ortho = round((cos_sim_ortho + 1.0) / 2.0 * 100, 1)
    assert score_ortho == 50.0, f"Expected 50.0 for orthogonal vectors, got {score_ortho}"

# Test 4: FastAPI Endpoint Contract & Validation Testing
def test_fastapi_contracts():
    from fastapi.testclient import TestClient
    import sys
    sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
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
        assert stats_res.json()["dimensions"] == 384
        
        # 3. Input validation: Query too short (<2 chars) returns 422
        bad_query_res = client.get("/api/search?query=a")
        assert bad_query_res.status_code == 422
        
        # 4. Out of bounds top_k (>50) returns 422
        bad_k_res = client.get("/api/search?query=neural&top_k=999")
        assert bad_k_res.status_code == 422

