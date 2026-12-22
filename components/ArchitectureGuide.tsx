import React from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';

interface ArchitectureGuideProps {
  onBack?: () => void;
}

const ArchitectureGuide: React.FC<ArchitectureGuideProps> = ({ onBack }) => {
  return (
    <motion.div
      className="min-h-screen pt-32 pb-20 px-6 max-w-4xl mx-auto"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.5 }}
    >
      {onBack && (
        <button
          onClick={onBack}
          className="group flex items-center gap-2 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white mb-12 transition-colors"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          <span>Back to Search</span>
        </button>
      )}

      <div className="bg-white dark:bg-[#292524] rounded-2xl shadow-xl overflow-hidden border border-stone-200 dark:border-stone-700/50">
        <div className="bg-[#1C1917] p-8 text-[#F7F5F0] border-b border-stone-200/10 dark:border-stone-700/60">
          <p className="text-xs uppercase tracking-widest text-[#D6D3D1] mb-2">System Architecture</p>
          <h2 className="text-3xl font-serif font-medium mb-2">Embedding &amp; FAISS Retrieval Pipeline</h2>
          <p className="text-stone-300 font-light">How WiSearch converts curated papers into L2-normalized dense vectors</p>
        </div>

        <div className="p-8 space-y-10">
          <div>
            <h3 className="text-xl font-serif text-[#1C1917] dark:text-[#F7F5F0] mb-4 flex items-center">
              <span className="bg-stone-100 dark:bg-stone-800 text-[#9A3412] dark:text-[#D6D3D1] border border-stone-200 dark:border-stone-700 w-8 h-8 rounded-full flex items-center justify-center mr-3 text-sm font-mono">1</span>
              The Concept: Vector Embeddings
            </h3>
            <p className="text-stone-600 dark:text-stone-400 leading-relaxed mb-4 font-light">
              Computers don&apos;t understand English directly. To match queries like &ldquo;teaching machines to recognize images&rdquo; with papers on visual recognition, we encode sentences into dense numerical vectors that capture semantic meaning.
            </p>
            <div className="bg-stone-50 dark:bg-stone-900/70 rounded-lg p-4 border border-stone-200 dark:border-stone-700/60 font-mono text-sm text-stone-700 dark:text-stone-300 mb-4">
              Query: &quot;Neural Networks&quot; <br />
              Vector: [0.041, -0.021, 0.943, ... 381 more dimensions]
            </div>
            <p className="text-stone-600 dark:text-stone-400 leading-relaxed font-light">
              <strong className="text-[#1C1917] dark:text-[#F7F5F0] font-medium">Why all-MiniLM-L6-v2?</strong> It is a lightweight Sentence Transformer that maps structured paper text into a 384-dimensional dense vector space, balancing semantic recall and low CPU latency across our 55-paper corpus.
            </p>
          </div>

          <div>
            <h3 className="text-xl font-serif text-[#1C1917] dark:text-[#F7F5F0] mb-4 flex items-center">
              <span className="bg-stone-100 dark:bg-stone-800 text-[#9A3412] dark:text-[#D6D3D1] border border-stone-200 dark:border-stone-700 w-8 h-8 rounded-full flex items-center justify-center mr-3 text-sm font-mono">2</span>
              Indexing Pipeline: <code className="ml-2 text-base font-mono text-[#9A3412] dark:text-[#D6D3D1]">backend/index_builder.py</code>
            </h3>
            <p className="text-sm text-stone-500 dark:text-stone-400 mb-3">
              Exact Python pipeline used to construct and serialize the FAISS index from <code className="font-mono">data/papers.json</code> (with CSV fallback):
            </p>
            <div className="bg-[#1C1917] rounded-lg overflow-hidden border border-stone-800">
              <div className="flex items-center px-4 py-2 bg-stone-900 border-b border-stone-800">
                <div className="w-3 h-3 rounded-full bg-red-500/80 mr-2"></div>
                <div className="w-3 h-3 rounded-full bg-yellow-500/80 mr-2"></div>
                <div className="w-3 h-3 rounded-full bg-green-500/80 mr-2"></div>
                <span className="ml-3 text-xs text-stone-400 font-mono">backend/index_builder.py</span>
              </div>
              <pre className="p-4 text-sm font-mono text-stone-200 overflow-x-auto leading-relaxed">
{`import json
import faiss
import numpy as np
import pandas as pd
from sentence_transformers import SentenceTransformer

# 1. Load canonical dataset (data/papers.json or research_papers.csv)
with open("../data/papers.json", "r", encoding="utf-8") as f:
    df = pd.DataFrame(json.load(f))

# 2. Structured representation combining Title, Domain, and Abstract
df["text_to_embed"] = (
    "Title: " + df["title"].fillna("")
    + " | Domain: " + df["domain"].fillna("")
    + " | Abstract: " + df["abstract"].fillna("")
)

# 3. Generate 384-dimensional dense embeddings
model = SentenceTransformer("all-MiniLM-L6-v2")
embeddings = model.encode(
    df["text_to_embed"].tolist(),
    show_progress_bar=False,
    batch_size=32
)
embeddings = np.array(embeddings, dtype="float32")

# 4. L2-normalize vectors & build exact Cosine Similarity index
faiss.normalize_L2(embeddings)
dimension = embeddings.shape[1]
index = faiss.IndexFlatIP(dimension)
index.add(embeddings)

# 5. Serialize index for FastAPI runtime
faiss.write_index(index, "papers_index.faiss")`}
              </pre>
            </div>
            <div className="mt-4 p-4 bg-stone-50 dark:bg-stone-800/60 border-l-4 border-[#9A3412] text-stone-700 dark:text-stone-300 text-sm rounded-r-lg">
              <strong>Architectural Rationale:</strong> Combining structured Title, Domain, and Abstract maximizes topic salience while preserving contextual semantic signals across dense 384-d representations.
            </div>
          </div>

          <div>
            <h3 className="text-xl font-serif text-[#1C1917] dark:text-[#F7F5F0] mb-4 flex items-center">
              <span className="bg-stone-100 dark:bg-stone-800 text-[#9A3412] dark:text-[#D6D3D1] border border-stone-200 dark:border-stone-700 w-8 h-8 rounded-full flex items-center justify-center mr-3 text-sm font-mono">3</span>
              Query-Time Similarity Scoring
            </h3>
            <p className="text-stone-600 dark:text-stone-400 leading-relaxed mb-4 font-light">
              At query time, FastAPI encodes the user&apos;s query in a threadpool, applies <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-stone-100 dark:bg-stone-800">faiss.normalize_L2</code>, and queries <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-stone-100 dark:bg-stone-800">IndexFlatIP</code> for exact inner-product (cosine) similarity. If the FastAPI server is unreachable, the frontend transparently switches to an offline browser fallback.
            </p>
            <pre className="bg-stone-50 dark:bg-stone-900/70 p-4 rounded-lg border border-stone-200 dark:border-stone-700/60 text-sm text-stone-700 dark:text-stone-300 font-mono overflow-x-auto">
{`faiss.normalize_L2(query_vector)
distances, indices = index.search(query_vector, effective_k)
# Maps cosine [-1.0, 1.0] -> calibrated [0.0%, 100.0%]`}
            </pre>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default ArchitectureGuide;
