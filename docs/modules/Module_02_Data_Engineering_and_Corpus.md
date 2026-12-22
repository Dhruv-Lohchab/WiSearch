# Module 2: The Raw Material — Data Engineering & Corpus Curation

**Document Version:** 1.0.0  
**Project:** WiSearch (Intelligent Semantic Search Engine)  
**Target Audience:** Development Team & Evaluation Panel

---

## 2.1 Corpus Architecture & Domain Breakdown

Before an AI model can perform vector similarity search, it requires a structured, clean, and representative dataset. For WiSearch, we curated a corpus of **55 foundational research papers** across the three most critical domains studied in Computer Science and Engineering:

```
                            CORPUS DOMAIN DISTRIBUTION (55 PAPERS)
                            
            ┌────────────────────────────────────────┬──────────────┬────────────┐
            │ Academic Domain                        │ Paper Count  │ Percentage │
            ├────────────────────────────────────────┼──────────────┼────────────┤
            │ 1. Artificial Intelligence & NLP       │ 20 Papers    │ 36.4%      │
            │ 2. Machine Learning Fundamentals       │ 21 Papers    │ 38.2%      │
            │ 3. Cloud Computing & Distributed Sys.  │ 14 Papers    │ 25.5%      │
            ├────────────────────────────────────────┴──────────────┼────────────┤
            │ TOTAL CURATED CORPUS                                  │ 55 PAPERS  │
            └───────────────────────────────────────────────────────┴────────────┘
```

### Why These Three Domains?
1. **AI & NLP:** Represents the cutting edge of language modeling (Transformers, BERT, GPT-3, SimCSE, Information Retrieval).
2. **Machine Learning:** Covers foundational mathematical optimization, regularization, and deep learning architectures (Adam, Dropout, ResNet, GANs, Random Forests, SVMs, PPO).
3. **Cloud & Distributed Computing:** Covers the infrastructure that makes large-scale computing possible (Google File System, MapReduce, Amazon Dynamo, Bigtable, CAP Theorem, Edge Computing).

---

## 2.2 Selection Criteria for Literature

To ensure the dataset represents high-impact science rather than arbitrary articles, papers were selected based on two rigorous academic criteria:

1. **Citation Threshold ($> 1,000$ Citations):**  
   Every paper included in the dataset is a landmark publication with widespread academic recognition (e.g., Vaswani et al. 2017 with $>100,000$ citations, He et al. 2016 with $>180,000$ citations).
2. **Ground-Truth Semantic Evaluability:**  
   Because this was built as Capstone-I, having 55 landmark papers allowed the team to hand-verify the semantic ground truth for every query during benchmarking, ensuring that retrieval precision ($P@5$) was mathematically verifiable.

---

## 2.3 The 7-Field Metadata Schema

Every research paper in WiSearch is modeled under a strict 7-field relational schema:

```typescript
export interface Paper {
  id: number;           // Unique integer primary key (1 to 55)
  title: string;        // Official publication title
  abstract: string;     // Author-provided executive abstract
  authors: string;      // Primary authors (e.g. "Vaswani A. et al.")
  year: number;         // Publication year (4-digit integer)
  domain: string;       // Categorical domain ("AI/NLP", "Machine Learning", "Cloud Computing")
  url: string;          // Direct authoritative source link (arXiv, ACM, IEEE, Nature)
}
```

### Why the Abstract is the Core Retrieval Target
In academic papers, the full text contains thousands of words including acknowledgments, experimental hyperparameters, and reference lists. Embedding full papers introduces substantial semantic noise. 

The **Abstract** was selected as the primary embedding target because:
* It is the most semantically concentrated section of any scientific document.
* It explicitly summarizes the problem statement, methodological innovation, and empirical conclusions in 150–250 words without conversational filler.

---

## 2.4 Multi-Format Synchronization Architecture

In production software engineering, different consumers require different data serializations. WiSearch maintains strict synchronization across **three representations of the same dataset**:

```
                               DATA SYNCHRONIZATION PIPELINE
                               
                                [data/papers.ts]
                         (TypeScript AST for React UI)
                                       │
                                       ▼
                              [data/papers.json]
                      (UTF-8 JSON for FastAPI Microservice)
                                       │
                                       ▼
                          [data/research_papers.csv]
                        [backend/research_papers.csv]
                      (Pandas DataFrame for FAISS Builder)
```

1. **`data/papers.json`:** Consumed by the FastAPI backend (`main.py`) for sub-millisecond in-memory dictionary lookup.
2. **`data/papers.ts`:** Consumed directly by React 19 / TypeScript for static type checking, instant autocomplete, and client-side fallback rendering.
3. **`data/research_papers.csv` & `backend/research_papers.csv`:** Consumed by Python Pandas during offline batch index creation (`index_builder.py`).

All 3 files contain the identical 55 papers. This guarantees that whether a user queries via the API or inspects local data, there are zero missing records.

---

## 2.5 Structured Semantic Salience Weighting

In early iterations of the project, text was concatenated naively:
```python
# NAIVE APPROACH (Flawed):
df['text_to_embed'] = df['title'] + " " + df['abstract']
```

### The Problem: Title Drowning
A paper title contains 5 to 10 words of dense topic identity (e.g., *"Attention Is All You Need"*). The abstract contains 200 words. When a transformer model applies mean-pooling over all tokens, the 10 title tokens are mathematically overwhelmed by the 200 abstract tokens.

### The Enterprise Solution: Structured Semantic Prompting
In [backend/index_builder.py](file:///c:/Important%20Files/Work/Antigravity%20Folder/WiSearch-main/backend/index_builder.py), we implemented structured semantic salience:
```python
df = df.fillna("")
df['text_to_embed'] = "Title: " + df['title'].astype(str) + " | Domain: " + df['domain'].astype(str) + " | Abstract: " + df['abstract'].astype(str)
```

By prefixing structural markers (`Title:`, `Domain:`, `Abstract:`):
1. The transformer's self-attention mechanism attends to the explicit relationship between the paper's title label and its abstract content.
2. Domain tags prevent cross-domain vector drift (e.g., preventing a cloud database paper from drifting into a biological database cluster).
