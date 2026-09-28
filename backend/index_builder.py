import json
import logging
import os
import faiss
import numpy as np
import pandas as pd
from sentence_transformers import SentenceTransformer

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s]: %(message)s")
logger = logging.getLogger("IndexBuilder")

def build_index():
    base_dir = os.path.dirname(os.path.abspath(__file__))
    data_path = os.path.join(base_dir, '..', 'data', 'papers.json')
    if not os.path.exists(data_path):
        data_path = os.path.join(base_dir, 'research_papers.csv')
    
    if not os.path.exists(data_path):
        logger.error(f"Could not find dataset at {data_path}")
        return False
        
    logger.info(f"Loading papers dataset from: {data_path}")
    if data_path.endswith('.json'):
        with open(data_path, 'r', encoding='utf-8') as f:
            papers = json.load(f)
        df = pd.DataFrame(papers)
    else:
        df = pd.read_csv(data_path)
        
    logger.info(f"Corpus loaded: {len(df)} papers verified.")
    
    # Structured representation: Domain & Title given deliberate structural salience
    df['text_to_embed'] = "Title: " + df['title'] + " | Domain: " + df['domain'] + " | Abstract: " + df['abstract']
    
    model_name = 'all-MiniLM-L6-v2'
    logger.info(f"Loading Sentence Transformer model: {model_name}...")
    model = SentenceTransformer(model_name)
    
    logger.info("Computing dense 384-dimensional vector embeddings...")
    embeddings = model.encode(df['text_to_embed'].tolist(), show_progress_bar=False, batch_size=32)
    embeddings = np.array(embeddings, dtype='float32')
    
    # Strict L2-normalization for exact Cosine Similarity
    faiss.normalize_L2(embeddings)
    dimension = embeddings.shape[1]
    
    logger.info(f"Constructing FAISS IndexFlatIP (dim={dimension})...")
    index = faiss.IndexFlatIP(dimension)
    index.add(embeddings)
    
    output_index_path = os.path.join(base_dir, "papers_index.faiss")
    faiss.write_index(index, output_index_path)
    logger.info(f"FAISS index successfully serialized to: '{output_index_path}' (Total: {index.ntotal} vectors)")
    return True

if __name__ == "__main__":
    build_index()
