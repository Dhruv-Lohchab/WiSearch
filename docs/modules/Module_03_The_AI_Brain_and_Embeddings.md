# Module 3: The AI Brain — Natural Language Processing & Embeddings

**Document Version:** 1.0.0  
**Project:** WiSearch (Intelligent Semantic Search Engine)  
**Target Audience:** Development Team & Evaluation Panel

---

## 3.1 What is a "Vector Embedding"?

Computers cannot perform arithmetic on letters, words, or sentences. They can only perform mathematical operations on numbers, matrices, and vectors.

> **Definition:** A **Vector Embedding** is a list (or 1D array) of continuous floating-point numbers that represents the *semantic meaning* of a piece of text inside a high-dimensional geometric space.

### The Intuition in 2 Dimensions
Imagine a 2D graph with an X-axis representing *"Technology"* and a Y-axis representing *"Animals"*:
* The word **"Computer"** might sit at coordinates `(0.9, 0.1)`.
* The word **"Laptop"** might sit at coordinates `(0.88, 0.12)`.
* The word **"Dog"** might sit at coordinates `(0.05, 0.95)`.

Because `"Computer"` and `"Laptop"` have nearly identical coordinates, the geometric distance between them is tiny. They are semantically related.

### In WiSearch: 384 Dimensions
Language is far too nuanced for 2 dimensions. A single word can be an action, a concept, a technical field, or an emotion. WiSearch uses **384 dimensions**. Every query and research paper is converted into a vector of **384 precise numbers**:
$$\vec{v} = [0.0412, -0.0891, 0.2314, \dots, -0.0156]_{1 \times 384}$$

---

## 3.2 The Evolutionary Timeline of NLP Representations

To defend this project before a technical panel, you must understand why earlier technologies were rejected in favor of Sentence Transformers:

```
                            EVOLUTION OF TEXT REPRESENTATIONS
                            
   [1970s: Bag of Words / TF-IDF]
     • Word counts and frequency ratios
     • Zero semantic understanding; exact lexical matches only.
                    │
                    ▼
   [2013: Static Word Embeddings (Word2Vec / GloVe)]
     • Dense low-dimensional vectors (e.g. 300-d)
     • Solved synonyms, BUT context-free (Polysemy failure:
       "Apple" the fruit vs "Apple" the tech company had the exact same vector).
                    │
                    ▼
   [2018: Contextual Transformers (BERT)]
     • Deep bidirectional self-attention
     • Words dynamically change meaning based on surrounding context.
     • PROBLEM FOR SEARCH: Requires concatenating query + document into a single
       forward pass. Searching 10,000 papers took 65 hours of GPU compute!
                    │
                    ▼
   [2019: Sentence-BERT (SBERT)] ◄─── (USED BY WiSearch)
     • Siamese bi-encoder network
     • Encodes queries and documents INDEPENDENTLY into fixed-length vectors.
     • Searching 10,000 papers takes under 15 milliseconds!
```

---

## 3.3 The Selected Model: `all-MiniLM-L6-v2`

In WiSearch, we selected the **`all-MiniLM-L6-v2`** model from the Sentence-Transformers library.

```
                      all-MiniLM-L6-v2 TECHNICAL SPECIFICATIONS
                      
      ┌───────────────────────────────┬────────────────────────────────────────┐
      │ Parameter                     │ Specification                          │
      ├───────────────────────────────┼────────────────────────────────────────┤
      │ Model Architecture            │ Bi-Encoder (Siamese Distilled BERT)    │
      │ Parameter Count               │ 22.7 Million Parameters                │
      │ Disk Footprint                │ ~80 Megabytes                          │
      │ Output Vector Dimensionality  │ 384 Dimensions (float32)               │
      │ Context Window Limit          │ 256 Wordpiece Tokens                   │
      │ CPU Encoding Speed            │ ~12 to 18 milliseconds per query       │
      │ Training Objective            │ 1 Billion+ Sentence Pairs (Contrastive)│
      └───────────────────────────────┴────────────────────────────────────────┘
```

### Why MiniLM? Why Not BERT-Large or GPT-4?
1. **Knowledge Distillation:** MiniLM is compressed from a larger teacher model using knowledge distillation. It retains **over 95% of the retrieval accuracy** of BERT-Base while executing **5x faster**.
2. **Serverless & CPU Efficiency:** At only 80MB on disk, it requires zero GPU hardware at inference time. It runs directly in RAM on standard consumer hardware, making it immediately deployable in production without expensive cloud GPU clusters.
3. **Contrastive Fine-Tuning:** Unlike raw BERT (which was trained to predict masked words), `all-MiniLM-L6-v2` was explicitly trained on sentence pairs to optimize cosine similarity for semantic search.

---

## 3.4 Bi-Encoder vs. Cross-Encoder Mechanics

Understanding the difference between a **Bi-Encoder** and a **Cross-Encoder** is the single most common question asked by AI panel evaluators.

```
      BI-ENCODER (WiSearch Architecture):              CROSS-ENCODER (Re-ranker):
      
       [Query]         [Document]                       [Query + Document]
          │                 │                                    │
          ▼                 ▼                                    ▼
    [Transformer]     [Transformer]                        [Transformer]
      Encoder A         Encoder B                       (Joint Cross-Attention)
          │                 │                                    │
          ▼                 ▼                                    ▼
       Vector u          Vector v                           Single Score
          └────────┬────────┘                                  [0.0 - 1.0]
                   ▼
         Cosine Similarity: ⟨u, v⟩
       (Pre-computable offline!)                         (Cannot pre-compute!)
```

* **Cross-Encoder:** Concatenates the query and paper together and passes them through cross-attention layers. Highly accurate, but computationally impossible for search because scoring 1,000 papers requires running the entire neural network 1,000 times for every single search!
* **Bi-Encoder (WiSearch):** Encodes the query and documents **separately**. All 55 papers are encoded **once offline** and saved to disk. At runtime, the server only encodes the user's short query (one forward pass $\approx 12\text{ms}$), then computes dot products against pre-computed vectors.

---

## 3.5 The Forward Pass & Mean-Pooling Math

When text is passed into `all-MiniLM-L6-v2`, how is a single 384-dimensional vector produced?

### Step 1: Tokenization
The input string is converted into discrete sub-word tokens $T$:
$$\text{"neural networks"} \to [\text{[CLS]}, \text{"neural"}, \text{"networks"}, \text{[SEP]}]$$

### Step 2: Transformer Encoder Layers
The tokens pass through 6 transformer encoder layers with multi-head self-attention. For every token position $i \in T$, the model outputs a 384-dimensional contextual hidden state $h_i$.

### Step 3: Mean Pooling
Because the number of tokens varies per document, we cannot use all token vectors directly. SBERT applies **Mean Pooling** over the token embeddings, taking their element-wise average across the sequence length $|T|$:
$$\vec{e}(S) = \frac{1}{|T|} \sum_{i \in T} \vec{h}_i$$

The output $\vec{e}(S)$ is a single, dense vector of shape $(1, 384)$ representing the semantic fingerprint of the entire input text.
