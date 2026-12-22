import { Paper, SearchResponse, ValidationResult } from '../types';
import { papers } from '../data/papers';

/**
 * Validates that a URL uses an allowed HTTP/HTTPS protocol.
 */
export const isSafeHttpUrl = (url: string): boolean => {
  if (typeof url !== 'string' || !url.trim()) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
};

/**
 * Validates the dataset integrity simulating the CSV checks.
 * Checks for missing values, valid years, and URL formats.
 */
export const validateDataset = (): ValidationResult => {
  try {
    if (!papers || papers.length === 0) {
      return { isValid: false, error: "Dataset is empty." };
    }

    for (const paper of papers) {
      if (!paper.title || paper.title.trim() === "") {
        console.error(`Row ID ${paper.id}: Missing title.`);
        return { isValid: false, error: `Row ID ${paper.id}: Missing title.` };
      }
      if (!paper.abstract || paper.abstract.trim() === "") {
        console.error(`Row ID ${paper.id}: Missing abstract.`);
        return { isValid: false, error: `Row ID ${paper.id}: Missing abstract.` };
      }
      if (!Number.isInteger(paper.year)) {
         console.error(`Row ID ${paper.id}: Year must be an integer.`);
         return { isValid: false, error: `Row ID ${paper.id}: Invalid year format.` };
      }
      if (!isSafeHttpUrl(paper.url)) {
         console.error(`Row ID ${paper.id}: Invalid URL.`);
         return { isValid: false, error: `Row ID ${paper.id}: Invalid URL format.` };
      }
    }
    
    return { isValid: true };
  } catch (e: any) {
    return { isValid: false, error: `Dataset load failed: ${e.message}` };
  }
};

const VALID_CONCEPTS = new Set([
  "ai", "ml", "nlp", "cnn", "rnn", "gan", "gans", "llm", "llms", "rag", "svm",
  "lstm", "xgboost", "ppo", "rl", "cap", "faiss", "bert", "sbert", "gpt",
  "resnet", "dropout", "adam", "overfitting", "memorizing", "memorising",
  "regularization", "regularisation", "generalization", "neural", "network",
  "networks", "machine", "learning", "deep", "transformer", "transformers",
  "attention", "residual", "vision", "image", "images", "cloud", "distributed",
  "serverless", "kubernetes", "docker", "security", "encryption", "privacy",
  "data", "database", "databases", "algorithm", "algorithms", "search",
  "retrieval", "semantic", "vector", "vectors", "embedding", "embeddings",
  "optimization", "gradient", "graph", "generative", "clustering", "cosine",
  "dense", "sparse", "bm25", "tfidf", "tf-idf", "distillation", "bigtable",
  "mapreduce", "gfs", "dynamo", "alphago", "artificial", "intelligence",
  "scale", "scaling", "server", "model", "models", "language", "text",
  "computer", "prediction", "robot", "robotics", "information", "framework",
  "architecture", "system", "systems", "reinforcement", "federated",
  "autoencoder", "autoencoders", "contrastive", "classification", "regression",
  "imagenet", "glove", "word2vec", "clip", "simcse", "terraform", "edge",
  "iot", "explainable", "xai", "zero-shot"
]);

const STOP_WORDS = new Set([
  "the", "and", "for", "with", "that", "this", "from", "how", "what", "why",
  "who", "which", "are", "was", "were", "can", "could", "would", "should",
  "about", "into", "using", "used", "use", "via", "based", "new", "large",
  "small", "many", "more", "most", "some", "show", "shows", "shown", "paper",
  "papers", "study", "work", "method", "methods", "approach", "approaches",
  "results", "performance", "high", "low", "two", "one", "set", "way"
]);

const CORPUS_WORDS: Set<string> = (() => {
  const words = new Set<string>();
  for (const paper of papers) {
    const combined = `${paper.title} ${paper.domain} ${paper.abstract}`.toLowerCase();
    for (const token of combined.split(/[^a-z0-9-]+/)) {
      if (token.length >= 3 && !STOP_WORDS.has(token)) {
        words.add(token);
      }
      if (token.includes('-')) {
        for (const sub of token.split('-')) {
          if (sub.length >= 3 && !STOP_WORDS.has(sub)) {
            words.add(sub);
          }
        }
      }
    }
  }
  return words;
})();

const getSimpleStems = (word: string): string[] => {
  const stems = [word];
  if (word.endsWith('ies') && word.length > 4) {
    stems.push(`${word.slice(0, -3)}y`);
  }
  if (word.endsWith('es') && word.length > 3) {
    stems.push(word.slice(0, -2));
  }
  if (word.endsWith('s') && word.length > 2) {
    stems.push(word.slice(0, -1));
  }
  if (word.endsWith('ing') && word.length > 5) {
    const base = word.slice(0, -3);
    stems.push(base, `${base}e`);
  }
  if (word.endsWith('ed') && word.length > 4) {
    stems.push(word.slice(0, -2), word.slice(0, -1));
  }
  return stems;
};

/**
 * Validates if a user's query is related to our CS/AI/Cloud domain.
 */
export const isDomainRelevant = (query: string): boolean => {
  const lowerQuery = query.toLowerCase().trim();
  if (lowerQuery.length < 2) return false;

  const queryWords = lowerQuery
    .split(/[\s,?!;:"'()[\]{}]+/)
    .filter(w => w.length > 0 && !STOP_WORDS.has(w));

  for (const word of queryWords) {
    if (VALID_CONCEPTS.has(word)) return true;

    const stems = getSimpleStems(word);
    if (stems.some(stem => VALID_CONCEPTS.has(stem))) {
      return true;
    }

    if (word.length >= 3 && CORPUS_WORDS.has(word)) {
      return true;
    }
  }

  return false;
};

/**
 * INTELLIGENT SEMANTIC SEARCH (Hybrid Fallback)
 * 1. Tries to connect to the Python FAISS micro-backend with a 2.5s network abort
 * 2. If backend is offline, gracefully falls back to TS simulated search
 */
export const simulateVectorSearch = async (query: string): Promise<SearchResponse> => {
  const cleanQuery = query.trim();
  if (!cleanQuery) return { papers: [], source: 'fallback' };

  try {
    // 1. Attempt connection to Python Micro-Backend FAISS + SentenceTransformers
    const API_BASE = (import.meta as any).env?.VITE_API_URL || 'http://localhost:8000';
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2500);

    const response = await fetch(`${API_BASE}/api/search?query=${encodeURIComponent(cleanQuery)}&top_k=6`, {
      signal: controller.signal
    });
    clearTimeout(timeoutId);

    if (response.ok) {
      const data = await response.json();
      const rawResults = Array.isArray(data?.results) ? data.results : [];
      const sanitizedPapers: Paper[] = rawResults
        .filter((p: any) => p && typeof p === 'object' && typeof p.title === 'string')
        .map((p: any) => {
          const numericScore = Number(p.score);
          const relevanceScore = Number.isFinite(numericScore)
            ? Math.min(100, Math.max(0, Math.round(numericScore)))
            : 0;
          const rawUrl = typeof p.url === 'string' ? p.url.trim() : '';

          return {
            id: Number.isFinite(Number(p.id)) ? Number(p.id) : 0,
            title: String(p.title),
            abstract: typeof p.abstract === 'string' ? p.abstract : '',
            authors: typeof p.authors === 'string' ? p.authors : 'Unknown',
            year: Number.isInteger(Number(p.year)) ? Number(p.year) : 0,
            domain: typeof p.domain === 'string' ? p.domain : 'Research',
            url: isSafeHttpUrl(rawUrl) ? rawUrl : '#',
            relevanceScore,
          };
        });

      const latencyMs = typeof data?.latency_ms === 'number' && Number.isFinite(data.latency_ms)
        ? data.latency_ms
        : undefined;

      return {
        papers: sanitizedPapers,
        source: 'semantic',
        latencyMs,
        cached: Boolean(data?.cached),
      };
    }
  } catch (backendError) {
    console.log("Python Backend offline or unreachable. Falling back to TS Simulated Search.");
  }

  // 2. FALLBACK: SIMULATION OF HYBRID SEARCH (Semantic + Lexical BM25)
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      try {
        const lowerQuery = cleanQuery.toLowerCase();
        const originalTerms = lowerQuery.split(/\s+/).filter(t => t.length >= 2);

        // 1. Semantic Concept Mapping (Simulating Vector Proximity)
        const semanticExpansions: string[] = [];

        // Concept: General AI / ML
        if (lowerQuery.includes("what is ai") || lowerQuery.includes("artificial intelligence") || lowerQuery.includes("teach computer") || lowerQuery.includes("intelligent") || lowerQuery.includes("how do computers learn") || lowerQuery.includes("machine learning")) {
          semanticExpansions.push("machine learning", "neural", "deep learning", "ai/nlp", "model");
        }

        // Concept: Neural Networks & Deep Learning
        if (lowerQuery.includes("neural network") || lowerQuery.includes("deep learning") || lowerQuery.includes("brain") || lowerQuery.includes("layer")) {
          semanticExpansions.push("neural", "network", "deep", "layer", "convolutional", "recurrent");
        }

        // Concept: Overfitting / Regularization / Memorizing
        if (lowerQuery.includes("overfit") || lowerQuery.includes("memoriz") || lowerQuery.includes("memoris") || lowerQuery.includes("regulariz") || lowerQuery.includes("regularis") || lowerQuery.includes("generaliz") || lowerQuery.includes("dropout")) {
          semanticExpansions.push("dropout", "overfitting", "regularization", "generalization", "neural");
        }

        // Concept: NLP & Text
        if (lowerQuery.includes("language") || lowerQuery.includes("text") || lowerQuery.includes("word") || lowerQuery.includes("translation") || lowerQuery.includes("understand") || lowerQuery.includes("nlp") || lowerQuery.includes("llm")) {
          semanticExpansions.push("nlp", "transformer", "bert", "representation", "sequence", "semantic");
        }

        // Concept: Vision & Images
        if (lowerQuery.includes("image") || lowerQuery.includes("vision") || lowerQuery.includes("picture") || lowerQuery.includes("see") || lowerQuery.includes("cnn")) {
          semanticExpansions.push("convolutional", "cnn", "visual", "recognition");
        }

        // Concept: Sequence / RNN / LSTM
        if (lowerQuery.includes("rnn") || lowerQuery.includes("lstm") || lowerQuery.includes("recurrent") || lowerQuery.includes("sequence")) {
          semanticExpansions.push("recurrent", "sequence", "long short-term memory");
        }

        // Concept: Generative / GAN
        if (lowerQuery.includes("gan") || lowerQuery.includes("adversarial") || lowerQuery.includes("generative")) {
          semanticExpansions.push("generative", "adversarial", "autoencoder");
        }

        // Concept: Search & Retrieval / RAG
        if (lowerQuery.includes("search") || lowerQuery.includes("find") || lowerQuery.includes("similar") || lowerQuery.includes("database") || lowerQuery.includes("rag")) {
          semanticExpansions.push("retrieval", "faiss", "vector", "dense", "index");
        }

        // Concept: SVM
        if (lowerQuery.includes("svm") || lowerQuery.includes("support vector")) {
          semanticExpansions.push("support vector", "classification", "supervised");
        }

        // Concept: Cloud & Scale
        if (lowerQuery.includes("cloud") || lowerQuery.includes("server") || lowerQuery.includes("scale") || lowerQuery.includes("big data")) {
          semanticExpansions.push("distributed", "storage", "cluster", "aws", "elastic");
        }

        // Generate independent scores for Lexical and Semantic engines
        const scoredPapers = papers.map(paper => {
          let lexicalScore = 0;
          let semanticScore = 0;

          const lowerTitle = paper.title.toLowerCase();
          const lowerAbstract = paper.abstract.toLowerCase();
          const lowerDomain = paper.domain.toLowerCase();
          const lowerAuthors = paper.authors.toLowerCase();

          // Phase A: Lexical Scoring (Simulating BM25)
          if (lowerTitle.includes(lowerQuery)) lexicalScore += 100;
          if (lowerAbstract.includes(lowerQuery)) lexicalScore += 60;
          if (lowerAuthors.includes(lowerQuery)) lexicalScore += 80;

          originalTerms.forEach(term => {
            if (lowerTitle.includes(term)) lexicalScore += 20;
            if (lowerAbstract.includes(term)) lexicalScore += 10;
            if (lowerDomain.includes(term)) lexicalScore += 15;
            if (lowerAuthors.includes(term)) lexicalScore += 30;
          });

          // Phase B: Semantic Scoring (Simulating FAISS Vector Distance)
          semanticExpansions.forEach(term => {
            if (lowerTitle.includes(term)) semanticScore += 25;
            if (lowerAbstract.includes(term)) semanticScore += 15;
            if (lowerDomain.includes(term)) semanticScore += 30;
          });

          // Recency boost applies mildly only if there's already a match
          if (paper.year > 2020) {
            if (lexicalScore > 0) lexicalScore += 5;
            if (semanticScore > 0) semanticScore += 5;
          }

          return { paper, lexicalScore, semanticScore };
        });

        // Phase C: Reciprocal Rank Fusion (RRF)
        const lexicalRanked = [...scoredPapers].sort((a, b) => b.lexicalScore - a.lexicalScore || a.paper.id - b.paper.id);
        const semanticRanked = [...scoredPapers].sort((a, b) => b.semanticScore - a.semanticScore || a.paper.id - b.paper.id);

        const k = 60;
        const maxPossibleRrf = 2 / (k + 1);
        const maxLexical = Math.max(0, ...scoredPapers.map(p => p.lexicalScore));
        const maxSemantic = Math.max(0, ...scoredPapers.map(p => p.semanticScore));
        const activeEngines = (maxLexical > 0 ? 1 : 0) + (maxSemantic > 0 ? 1 : 0);

        const rrfPapers = scoredPapers
          .map(entry => {
            const lexRank = lexicalRanked.findIndex(p => p.paper.id === entry.paper.id) + 1;
            const semRank = semanticRanked.findIndex(p => p.paper.id === entry.paper.id) + 1;

            const rrfScore =
              (entry.lexicalScore > 0 ? 1 / (k + lexRank) : 0) +
              (entry.semanticScore > 0 ? 1 / (k + semRank) : 0);

            if (rrfScore <= 0) {
              return { ...entry.paper, relevanceScore: 0, rawStrength: 0 };
            }

            const rrfNormalized = Math.min(1, rrfScore / maxPossibleRrf);
            const lexNormalized = maxLexical > 0 ? entry.lexicalScore / maxLexical : 0;
            const semNormalized = maxSemantic > 0 ? entry.semanticScore / maxSemantic : 0;
            const strengthNormalized = activeEngines > 0
              ? (lexNormalized + semNormalized) / activeEngines
              : 0;

            const combinedSignal = 0.55 * rrfNormalized + 0.45 * strengthNormalized;
            const calibratedScore = Math.min(94, Math.max(54, Math.round(54 + combinedSignal * 40)));

            return {
              ...entry.paper,
              relevanceScore: calibratedScore,
              rawStrength: entry.lexicalScore + entry.semanticScore,
            };
          })
          .filter(p => (p.relevanceScore ?? 0) > 0)
          .sort((a, b) => (b.relevanceScore ?? 0) - (a.relevanceScore ?? 0) || b.rawStrength - a.rawStrength)
          .slice(0, 6)
          .map(({ rawStrength: _rawStrength, ...paper }) => paper);

        resolve({ papers: rrfPapers, source: 'fallback' });
      } catch (error) {
        reject(new Error("Failed to process hybrid search."));
      }
    }, 450);
  });
};
