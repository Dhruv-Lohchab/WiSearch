# Capstone Project-II Report

## **WiSearch: Intelligent Semantic Search Engine Using Transformer-Based Models**

*submitted in partial fulfillment of the requirements for the award of the degree of*

**BACHELOR OF TECHNOLOGY**  
in  
**COMPUTER SCIENCE AND ENGINEERING**

---

### **Submitted by**
| S. No. | Student Name | Roll Number |
| :---: | :--- | :--- |
| 1 | Dhruv | 2K23CSUN01080 |
| 2 | Raahi Singh | 2K23CSUN01106 |
| 3 | Yogeeta | 2K23CSUN01192 |
| 4 | Chaitanya Dhawan | 2K23CSUN01139 |
| 5 | B. Siva Nandini | 2K23CSUN01136 |
| 6 | Karthik Reddy | 2K23CSUN01087 |
| 7 | Abhishek Gusain | 2K23CSUN01062 |

### **Under the supervision of**
**Dr. Meena Chaudhary**  
*(Supervisor / Designation: [Insert Exact Designation, e.g., Associate Professor])*

**Department of Computer Science and Technology**  
**Manav Rachna University, Faridabad**  
**May, 2026**  
*(Project Code: CP_CST_022)*

---

## SUPERVISOR CERTIFICATE

This is to certify that the project report entitled **"WiSearch: Intelligent Semantic Search Engine Using Transformer-Based Models"** submitted by **Dhruv (2K23CSUN01080)**, **Raahi Singh (2K23CSUN01106)**, **Yogeeta (2K23CSUN01192)**, **Chaitanya Dhawan (2K23CSUN01139)**, **B. Siva Nandini (2K23CSUN01136)**, **Karthik Reddy (2K23CSUN01087)**, and **Abhishek Gusain (2K23CSUN01062)** is a bona fide record of the work carried out by them under my supervision and guidance.

This work has not been submitted elsewhere for the award of any other degree/diploma. The project fulfills the requirements of the course **Capstone Project-II** as prescribed by **Manav Rachna University**.

To the best of my knowledge, the work presented in this report is original and has been carried out in accordance with the academic standards and guidelines.

**Date:** `__________________`  
**Place:** Faridabad  

`______________________________`  
**(Signature of Supervisor)**  
**Name of Supervisor:** Dr. Meena Chaudhary  
**Designation:** `[Insert Exact Designation]`  
**Department:** Computer Science and Technology

---

## STUDENT DECLARATION

We, **Dhruv (2K23CSUN01080)**, **Raahi Singh (2K23CSUN01106)**, **Yogeeta (2K23CSUN01192)**, **Chaitanya Dhawan (2K23CSUN01139)**, **B. Siva Nandini (2K23CSUN01136)**, **Karthik Reddy (2K23CSUN01087)**, and **Abhishek Gusain (2K23CSUN01062)** hereby declare that the project entitled **"WiSearch: Intelligent Semantic Search Engine Using Transformer-Based Models"** is a record of original work carried out by us under the guidance of **Dr. Meena Chaudhary** in partial fulfillment of the requirements for the award of the degree of **Bachelor of Technology** from **Manav Rachna University**.

We further declare that this project has not been submitted previously, in part or in full, for the award of any other degree, diploma, or certification in this or any other institution.

We also affirm that all sources of information used in this project have been properly acknowledged and cited in the report.

**Date:** `__________________`  
**Place:** Faridabad  

**Student Names & Signatures:**

| Name | Roll Number | Signature |
| :--- | :--- | :--- |
| Dhruv | 2K23CSUN01080 | `__________________` |
| Raahi Singh | 2K23CSUN01106 | `__________________` |
| Yogeeta | 2K23CSUN01192 | `__________________` |
| Chaitanya Dhawan | 2K23CSUN01139 | `__________________` |
| B. Siva Nandini | 2K23CSUN01136 | `__________________` |
| Karthik Reddy | 2K23CSUN01087 | `__________________` |
| Abhishek Gusain | 2K23CSUN01062 | `__________________` |

---

## ABSTRACT *(Page i)*

Finding the right research paper quickly is one of the most important—and often most frustrating—parts of academic work. Most traditional search portals still depend on exact word matching. When a student types a question using simple, everyday words that differ from the technical language inside a paper, the search engine often returns zero results or hides the most useful papers. In information retrieval, this well-known gap is called the **vocabulary mismatch problem**. It slows down literature surveys, especially for beginners who understand the idea they are looking for but do not yet know the exact academic terminology.

**WiSearch** was built to solve this everyday problem by focusing on *meaning* instead of literal wording. The goal of the project is to design, build, and evaluate a fast, accessible, and reliable semantic search engine over a curated collection of foundational computer science research papers. Instead of comparing text character by character, WiSearch uses a lightweight pre-trained transformer model (`all-MiniLM-L6-v2`) to turn both research papers and user queries into 384-dimensional numerical representations that capture context and intent. Each paper is represented using a combined structure of its title, subject domain, and abstract so its core theme stays clear during search.

All paper vectors are scaled to unit length and stored inside **FAISS (`IndexFlatIP`)**, which performs exact inner-product search equivalent to cosine similarity. This allows WiSearch to find the closest conceptual matches accurately without requiring any expensive graphics hardware or task-specific training. The system is built as a clean, decoupled web application combining an asynchronous **Python FastAPI** backend—equipped with non-blocking query processing, input validation bounds, automatic index startup checks, and an in-memory cache of up to 200 recent searches—with a responsive **React and TypeScript** frontend featuring domain filtering, clear match scores, safe external links, and an automatic backup search if the backend is unavailable.

Evaluation was carried out using both automated tests and a structured 10-query benchmark covering everyday phrasing and technical queries across 55 curated papers in AI/NLP, Machine Learning, and Cloud Computing. All four automated verification tests passed. On the benchmark, traditional keyword matching succeeded on only 60.0% of queries, missing key papers when exact words did not overlap, while WiSearch successfully retrieved the relevant papers in 100.0% of test cases within the top three results, with an average search latency of about 14.2 milliseconds. Overall, WiSearch shows that modern meaning-based search can be simple, fast, transparent, and practical for everyday student and academic use.

**Keywords:** Semantic Search, Sentence Transformers, FAISS, Vocabulary Mismatch, Academic Information Retrieval

---

## ACKNOWLEDGEMENT *(Page ii)*

We would like to express our sincere gratitude to our project supervisor, **Dr. Meena Chaudhary**, Department of Computer Science and Technology, Manav Rachna University, for her steady guidance, honest feedback, and encouragement throughout both Capstone Project-I and Capstone Project-II. Her advice helped us turn an initial idea into a well-structured and working software system.

We are also thankful to the Head of Department and the faculty members of the Department of Computer Science and Technology, Manav Rachna University, Faridabad, for providing us with the academic environment, evaluation reviews, and resources needed to complete this work.

Finally, we gratefully acknowledge the open-source communities behind Sentence Transformers, FAISS, FastAPI, and React, whose tools made it possible for a student team to build and test this project effectively, as well as our classmates and families for their continuous support.

**Dhruv (2K23CSUN01080)**  
**Raahi Singh (2K23CSUN01106)**  
**Yogeeta (2K23CSUN01192)**  
**Chaitanya Dhawan (2K23CSUN01139)**  
**B. Siva Nandini (2K23CSUN01136)**  
**Karthik Reddy (2K23CSUN01087)**  
**Abhishek Gusain (2K23CSUN01062)**

---

## LIST OF ABBREVIATIONS *(Page vii)*

| Abbreviation | Full Form |
| :--- | :--- |
| AI | Artificial Intelligence |
| API | Application Programming Interface |
| BERT | Bidirectional Encoder Representations from Transformers |
| BM25 | Best Matching 25 |
| CPU | Central Processing Unit |
| CSV | Comma-Separated Values |
| FAISS | Facebook AI Similarity Search |
| IP | Inner Product |
| IR | Information Retrieval |
| JSON | JavaScript Object Notation |
| LRU | Least Recently Used |
| ML | Machine Learning |
| NLP | Natural Language Processing |
| RAM | Random Access Memory |
| REST | Representational State Transfer |
| SBERT | Sentence-BERT |
| SDG | Sustainable Development Goal |
| SPA | Single-Page Application |
| TF-IDF | Term Frequency–Inverse Document Frequency |
| UI / UX | User Interface / User Experience |
| URL | Uniform Resource Locator |
| WBS | Work Breakdown Structure |

*(Note: After pasting into Word, right-click the Table of Contents, List of Figures, and List of Tables → **Update Field** so page numbers match automatically.)*

---

# 1. Introduction

## 1.1 Background
Every research project begins with reading what others have already built. As the number of published academic papers grows rapidly across platforms like arXiv, IEEE, and ACM, finding the right paper has become harder than ever. Traditional search engines were designed to match exact words typed by the user against words stored inside a document. While this works well when a user already knows exact technical terms, it breaks down in academic learning—where people often explore new concepts using simple, everyday language.

## 1.2 Problem Statement
Conventional keyword-based search portals fail to return relevant papers whenever a user phrases a question differently from the author of the paper. This gap, known as the **vocabulary mismatch problem**, leaves students and researchers facing zero results or unrelated links—not because the paper is missing, but because the surface words do not match.

## 1.3 Motivation
Missing a foundational research paper simply because you did not guess the right technical keyword is a frustrating barrier to learning. We wanted to build a tool that listens to *what a user means*, rather than strictly checking *what words they typed*. Making meaning-based search simple, fast, and open for students motivated the entire design of WiSearch.

## 1.4 Scope
**What is covered:**
* Semantic search over a curated, verified dataset of **55 foundational research papers** across **AI/NLP**, **Machine Learning**, and **Cloud Computing**.
* A decoupled full-stack web application consisting of a **Python FastAPI** backend with **FAISS** vector retrieval and a **React + TypeScript** frontend.
* Automated testing, a 10-query comparative benchmark, query caching, input size protection, and graceful offline fallback behavior.

**What is not covered (current boundaries):**
* Live web crawling or automatic syncing with external publishers like arXiv.
* User accounts, login systems, or personal reading histories.
* Multilingual or non-English queries in the current model version.

## 1.5 Objectives
The main objectives of the project are as follows:
1. To build a semantic search engine that understands natural-language intent rather than relying only on exact keyword matches.
2. To implement fast, exact vector similarity retrieval using `all-MiniLM-L6-v2` and **FAISS (`IndexFlatIP`)** with calibrated relevance scores.
3. To curate and synchronize a clean, reliable dataset of 55 landmark academic papers with standardized metadata.
4. To design a clean, responsive web interface with topic checks, input limits, safe external links, and offline fallback support.
5. To validate the completed system through automated tests and a repeatable benchmark comparing keyword search against semantic retrieval.

## 1.6 Applications
* **Academic Digital Libraries & College Portals:** Helps students discover relevant papers during literature reviews even without knowing specialized jargon.
* **E-Learning & Research Guidance Platforms:** Supports self-directed learning by connecting beginner questions directly to foundational papers.
* **Enterprise & Technical Knowledge Bases:** The same design can be adapted to search internal manuals, policies, or engineering documentation by meaning.
* **Legal & Patent Discovery:** Useful in domains where identical ideas are frequently written using varied formal phrasing.

## 1.7 Mapping with Relevant SDGs
* **SDG 4 — Quality Education:** WiSearch lowers the language and terminology barrier that often blocks early-stage students from finding key academic material. By accepting natural questions, it encourages independent research and wider access to quality learning resources.
* **SDG 9 — Industry, Innovation, and Infrastructure:** WiSearch upgrades traditional keyword-based knowledge infrastructure into modern, meaning-aware search using lightweight open-source AI models that run efficiently on standard computers without costly hardware.

---

# 2. Literature Review and Comparative Analysis

## 2.1 Literature Review
Early information retrieval relied on **lexical models** such as TF-IDF [1] and BM25 [2], which score documents based on word frequency and rarity. Although fast and dependable for exact terms, these methods treat every word independently—meaning a query like *"preventing networks from memorizing data"* shares almost no overlap with a paper titled *"Dropout"* [6].

The arrival of the Transformer architecture [3] and **BERT** [4] allowed computers to read words inside their full sentence context. However, using standard BERT directly for search is slow because the query and every document must be processed together. **Sentence-BERT (SBERT)** [5] solved this problem by training a twin-network (bi-encoder) that turns any sentence into a single reusable list of numbers. Because papers can be converted once ahead of time, searching becomes a fast mathematical comparison. Paired with **FAISS** [7] for high-speed similarity search and guided by zero-shot retrieval benchmarks such as **BEIR** [8], lightweight models like `all-MiniLM-L6-v2` make real-time semantic search practical on everyday laptops.

## 2.2 Comparative Analysis

**Table 2.1: Comparative Analysis of Existing Work**

| S. No. | Author(s) & Year | Technique Used | Results | Limitations |
| :---: | :--- | :--- | :--- | :--- |
| 1 | Salton & McGill (1983) [1]; Robertson & Zaragoza (2009) [2] | Lexical word-matching (TF-IDF, BM25) | Very fast exact-word retrieval using inverted indexes | Fails on vocabulary mismatch; ignores meaning and synonyms |
| 2 | Devlin et al. (2019) [4] | Contextual Transformer (BERT) | Strong language understanding across NLP tasks | Too slow for live search if comparing every query-paper pair directly |
| 3 | Reimers & Gurevych (2019) [5] | Sentence-BERT (Siamese Bi-Encoder) | Fast reusable sentence vectors suited for semantic similarity | Needs a dedicated search index to retrieve efficiently at scale |
| 4 | Johnson et al. (2021) [7] | FAISS vector similarity search library | Fast exact and approximate nearest-neighbor retrieval | Handles math/indexing only; requires an embedding model and UI layer |

## 2.3 Research Gap
While industrial search platforms already use advanced neural retrieval, they depend on massive private datasets, costly GPU infrastructure, and complex pipelines that are hard for students to study or reproduce. On the other hand, simple classroom keyword search tools fail whenever users use everyday phrasing. **WiSearch fills this gap** by demonstrating an honest, reproducible, zero-shot semantic search system built with lightweight open-source tools that runs smoothly on standard hardware and beats keyword search on vocabulary mismatch queries.

---

# 3. Proposed Solution

## 3.1 Methodology
WiSearch follows a clear, two-pipeline design so that slow text reading happens only once ahead of time, keeping live searches fast:

1. **Offline Indexing Pipeline (runs once):** Loads all 55 papers, combines each paper's `title`, `domain`, and `abstract` into a single structured line, converts it into a **384-dimensional vector** using `all-MiniLM-L6-v2` (batch size **32**), scales each vector to unit length ($L_2$-normalization), and stores them inside a **FAISS `IndexFlatIP`** index saved to disk.
2. **Online Search Pipeline (runs per query):** Accepts a validated natural-language query, checks if the result is already in quick memory (cache), converts the query into a 384-D unit vector using the same model, searches FAISS for the closest matches, converts raw similarity scores into a clean `0%–100%` scale, and returns the ranked results to the web interface.

Because every vector is scaled to length `1.0`, the inner product computed by `IndexFlatIP` is mathematically identical to **Cosine Similarity** ($\cos\theta \in [-1.0, 1.0]$). Raw scores are converted into a friendly percentage using:

$$\text{Score} = \text{round}\left( \frac{\max(-1.0,\ \min(1.0,\ \cos\theta)) + 1.0}{2.0} \times 100.0,\ 1 \right)$$

## 3.2 System Design/Architecture
WiSearch uses a decoupled three-layer architecture:
* **Frontend Layer (React + TypeScript + Vite):** Presents a clean search interface, filters out clearly unrelated searches before calling the server, enforces a 2.5-second safety timeout, and falls back smoothly to a built-in client search if the backend is offline.
* **Backend API Layer (Python FastAPI + Uvicorn):** Receives search requests, enforces safe input limits, checks the in-memory cache, runs model encoding in a background worker thread so other users are never blocked, and auto-rebuilds the index if missing on startup.
* **Storage & Vector Layer (JSON/CSV + FAISS):** Holds the synchronized 55-paper dataset (`data/papers.json` / `research_papers.csv`) alongside the serialized `papers_index.faiss` vector index.

```mermaid
flowchart LR
    subgraph Offline["Offline Pipeline (Runs Once)"]
        D["55 Papers (JSON / CSV)"] --> C["Combine: Title + Domain + Abstract"]
        C --> M1["all-MiniLM-L6-v2 (384-D, batch=32)"]
        M1 --> N1["Unit L2 Normalization"]
        N1 --> F["FAISS IndexFlatIP (Saved to Disk)"]
    end

    subgraph Online["Online Pipeline (Every User Query)"]
        U["User Query (React UI)"] --> G["Topic & Length Check"]
        G --> API["FastAPI /api/search"]
        API --> CH{"In Cache?"}
        CH -- Yes --> R["Return Ranked Cards"]
        CH -- No --> M2["Encode Query (Background Thread)"]
        M2 --> N2["L2 Normalize + FAISS Search"]
        N2 --> S["Calibrate Score (0% - 100%)"]
        S --> R
    end

    F --> N2
```

*Replace the box for **Figure 3.1: System Architecture of the Proposed Solution** in Word with the clean rendered version of this diagram (or your corrected architecture image).*

## 3.3 Hardware/Software Requirements

### 3.3.1 Hardware Requirements
**Table 3.1: Hardware Requirements**

| S. No. | Component | Specification |
| :---: | :--- | :--- |
| 1 | Processor | Modern multi-core CPU (Intel i5 / AMD Ryzen 5 or higher; no GPU required at runtime) |
| 2 | RAM | Minimum 8 GB (16 GB recommended for smooth multitasking) |
| 3 | Storage | At least 2 GB free disk space (for Python libraries, model weights ~80 MB, and Node modules) |

### 3.3.2 Software Requirements
**Table 3.2: Software Requirements**

| S. No. | Software | Version / Details |
| :---: | :--- | :--- |
| 1 | Operating System | Windows 10/11 (compatible with macOS and Linux) |
| 2 | Programming Language | Python 3.10+ (Backend) and TypeScript / JavaScript (Frontend) |
| 3 | Frameworks / Libraries | FastAPI, Uvicorn, Sentence Transformers (`all-MiniLM-L6-v2`), FAISS (`faiss-cpu`), NumPy, Pandas, Pytest, React 19, Vite, Framer Motion |
| 4 | Database / Storage | Curated JSON & CSV dataset (`papers.json`, `research_papers.csv`) + serialized FAISS index (`papers_index.faiss`) |

## 3.4 Algorithms/Pseudocode/Flow Diagrams

**Pseudocode — Offline Indexing (`backend/index_builder.py`):**
```text
1. Load 55 papers from data/papers.json (fallback to research_papers.csv)
2. For each paper:
     text_to_embed = "Title: " + title + " | Domain: " + domain + " | Abstract: " + abstract
3. Encode all texts using all-MiniLM-L6-v2 with batch_size = 32 (output: 55 x 384 float32)
4. Normalize every vector to unit length (L2 normalization)
5. Create FAISS IndexFlatIP(384) and insert all 55 vectors
6. Save index to backend/papers_index.faiss
```

**Pseudocode — Online Search (`backend/main.py` & `utils/searchLogic.ts`):**
```text
1. User enters query (max 300 chars in UI)
2. Run isDomainRelevant(query); if unrelated, show helpful guidance message
3. Send GET /api/search?query=...&top_k=6 (2.5s timeout; fallback search if offline)
4. Server validates bounds (query: 2-400 chars, top_k: 1-50)
5. If query:top_k is in query_cache -> return cached results immediately
6. Encode query on background thread -> L2 normalize -> FAISS index.search()
7. Map cosine similarity [-1, 1] to calibrated percentage [0, 100]
8. Store in cache (max 200 entries) and return ranked paper cards
```

*(For **Figure 3.2: Flow Diagram of the Proposed System**, insert a clean flow chart without any draft placeholder labels.)*

## 3.5 Dataset Description
WiSearch operates on a curated, verified dataset of **55 landmark computer science research papers** synchronized across `data/papers.json`, `data/papers.ts`, `data/research_papers.csv`, and `backend/research_papers.csv`:

* **Domain Distribution (55 Papers Total):**
  * **AI / Natural Language Processing (`AI/NLP`):** 20 papers
  * **Machine Learning (`Machine Learning`):** 21 papers
  * **Cloud Computing (`Cloud Computing`):** 14 papers
* **Seven Standardized Fields:** `id`, `title`, `abstract`, `authors`, `year`, `domain`, and `url`.
* **Preprocessing:** Before encoding, each paper is formatted as `Title + Domain + Abstract` so its overall topic stays clear alongside the detailed summary. Every URL is verified to begin with `http` or `https`, and missing values are checked automatically during testing.

---

# 4. Implementation

## 4.1 Implementation Overview
Development moved smoothly from early prototype scripts in Capstone Project-I into a clean, decoupled client-server application in Capstone Project-II. The backend runs locally on `http://localhost:8000` using FastAPI and Uvicorn, while the frontend runs on `http://localhost:3000` using React 19 and Vite. All project source files, automated tests, benchmarks, and modular documentation are version-controlled on GitHub.

## 4.2 Module Description

### 4.2.1 Module 1: Data Engineering & Corpus Pipeline
Maintains the 55-paper master corpus (`data/papers.json`, CSVs, and TypeScript data mirror) with consistent schemas, valid publication years, verified external URLs, and structured text formatting (`Title | Domain | Abstract`).

### 4.2.2 Module 2: Embedding & FAISS Vector Index (`backend/index_builder.py`)
Loads `all-MiniLM-L6-v2` (22M parameters, ~80 MB), encodes all 55 papers in batches of 32 into 384-D vectors, applies $L_2$-normalization, constructs an exact `IndexFlatIP` index, and writes `papers_index.faiss` to disk for instant restarts.

### 4.2.3 Module 3: Asynchronous FastAPI Microservice (`backend/main.py`)
Provides three REST endpoints via FastAPI `lifespan` management:
* `GET /api/health` — Reports server readiness, uptime, model load state, and corpus size.
* `GET /api/stats` — Exposes model name, dimensions (`384`), index type (`IndexFlatIP`), and cache count.
* `GET /api/search` — Performs validated, non-blocking search (`asyncio.to_thread` bounded by a concurrency semaphore), cosine-to-percentage score calibration (`calibrate_cosine_score`), and thread-safe `OrderedDict` LRU caching (up to 200 entries) with consistent `latency_ms` reporting.

It enforces strict safety guards—trimmed query bounds (2–400 chars), `top_k` bounds (1–50), per-IP rate limiting (60 requests/min), restricted trusted CORS origins, `NaN` sanitization, and SHA-256 parity checks that automatically rebuild `papers_index.faiss` if missing or out of sync on startup.

### 4.2.4 Module 4: React Frontend & Resilient Client (`App.tsx`, `components/`, `utils/searchLogic.ts`)
Delivers a clean, minimal search interface with:
* Trimmed input limits (`maxLength=400`, matching backend) and whole-word/acronym domain validation (`isDomainRelevant`, supporting 2+ character terms like `AI`, `ML`, `CNN`, `RAG`, `SVM`).
* Request cancellation guards preventing race conditions, dedicated `SearchState.ERROR` UI feedback, and a 2.5-second request timeout that switches smoothly to an in-browser backup search when offline—clearly badging `"FastAPI + FAISS"` vs. `"Offline Backup Mode"`.
* Clear `PaperCard` layouts displaying domain badge, year, calibrated match percentage, authors, selectable abstract text, and protocol-verified external links (`isSafeHttpUrl` + `rel="noopener noreferrer"`), plus an interactive **Architecture** view.
* Persistent light/dark theme preference (`localStorage`) and once-per-session intro screen (`sessionStorage`).

### 4.2.5 Module 5: Automated Testing & Benchmark Suite (`backend/tests/test_backend.py`, `backend/benchmark.py`)
Provides 4 repeatable `pytest` checks covering dataset integrity, embedding dimensions and normalization, score calibration math, and live API endpoint contracts—alongside a 10-query benchmark script comparing keyword matching against dense semantic search.

## 4.3 Tools and Technologies Used
* **Python, FastAPI & Uvicorn:** Chosen for clean API design, automatic input validation, and smooth asynchronous request handling.
* **Sentence Transformers (`all-MiniLM-L6-v2`):** Lightweight, accurate, and fast enough for real-time CPU search without paid GPUs.
* **FAISS (`IndexFlatIP`):** Gives exact cosine similarity ranking over normalized vectors with minimal code and instant speed.
* **React 19, TypeScript & Vite:** Delivers fast UI updates, type-safe code, and automatic protection against unsafe text rendering.
* **Pytest & Git/GitHub:** Supports automated verification and clean version history across development stages.

## 4.4 Final Product Demonstration
*(Insert clean screenshots of the running WiSearch app as **Figure 4.1: Screenshot of the Final System** — e.g., landing page + search results for a vocabulary mismatch query such as "stopping a computer model from simply memorising training examples" surfacing **Dropout** at the top.)*

---

# 5. Results and Discussion

## 5.1 Testing
System quality was verified through automated unit and integration tests using `pytest` (`backend/tests/test_backend.py`), alongside manual UI testing for edge cases and offline fallback behavior.

**Table 5.1: Test Cases and Results**

| Test Case ID | Description | Expected Output | Actual Output | Status |
| :---: | :--- | :--- | :--- | :---: |
| TC01 | Dataset integrity check (`test_dataset_integrity`) | Exactly 55 papers; all 7 required fields present, integer year, valid `http` URL | All 55 records passed schema and link validation | **Pass** |
| TC02 | Embedding dimension & normalization (`test_embedding_normalization_contract`) | 384-D vector output with unit $L_2$-norm equal to `1.0` | Shape `(1, 384)` verified; norm = `1.0` within $10^{-5}$ | **Pass** |
| TC03 | Score calibration formula (`test_score_calibration`) | Identical vectors = `100.0%`; orthogonal vectors = `50.0%` | Exact outputs `100.0` and `50.0` matched | **Pass** |
| TC04 | FastAPI endpoint & security bounds (`test_fastapi_contracts`) | `/api/health` & `/api/stats` return `200 OK` (dim 384); short query or `top_k=999` returns `422` | Endpoints returned `200 OK`; invalid inputs rejected with `422` | **Pass** |
| TC05 | Offline backend resilience (manual UI test) | Frontend switches cleanly to backup search within 2.5 s when backend is stopped | Backup results displayed smoothly with no blank screen | **Pass** |

## 5.2 Results
To measure real search effectiveness, `backend/benchmark.py` ran **10 standardized test queries** against the identical 55-paper corpus: **6 vocabulary mismatch queries** (using everyday phrasing without technical jargon) and **4 direct technical queries**.

* **Traditional Keyword Search (Baseline):** Achieved **60.0%** overall hit rate (missing 4 out of 6 vocabulary mismatch queries—including Regularization/Dropout, Vision/ResNet, Generative/GANs, and RL/PPO—because the exact words did not appear).
* **WiSearch (Semantic + FAISS `IndexFlatIP`):** Achieved **100.0%** overall hit rate, placing the expected foundational paper inside the **Top-3** results for every tested query.
* **Average Query Latency:** **~14.2 ms** for cold vector search and encoding on CPU (vastly faster than the initial 2-second target), and near-instant on repeated cached queries.

*(For **Figure 5.1: Results of the Proposed System**, insert a clean bar chart comparing Keyword Search **60%** vs. WiSearch **100%** and a screenshot of the `benchmark.py` / `pytest` terminal output.)*

## 5.3 Comparison with Existing Systems

**Table 5.2: Comparison with Existing Systems**

| Parameter | Keyword Search (TF-IDF / BM25) | Heavy Neural Search (Cross-Encoder BERT) | WiSearch (Proposed System) |
| :--- | :--- | :--- | :--- |
| **Vocabulary Mismatch Handling** | Poor (fails without exact word overlap) | Very High | **High (100% on 10-query benchmark)** |
| **Retrieval Speed (CPU)** | Very Fast | Very Slow (scores every pair live) | **Fast (~14.2 ms average)** |
| **Hardware Requirement** | Standard CPU | GPU typically required | **Standard CPU (~80 MB model)** |
| **Task-Specific Training Needed** | No | Often Yes | **No (zero-shot pre-trained)** |
| **Academic Reproducibility** | High | Low (complex/costly setup) | **High (open, tested, documented)** |

## 5.4 Achievement of Objectives

**Table 5.3: Achievement of Objectives**

| S. No. | Objective | How Achieved | Status |
| :---: | :--- | :--- | :---: |
| 1 | Understand query intent beyond keywords | Integrated `all-MiniLM-L6-v2` semantic bi-encoder with structured `Title + Domain + Abstract` embeddings | **Achieved** |
| 2 | Fast, exact vector similarity retrieval | Built $L_2$-normalized **FAISS `IndexFlatIP`** index achieving ~14.2 ms search latency | **Achieved** |
| 3 | Reliable, clean 55-paper dataset | Synchronized 55 papers (20 AI/NLP, 21 ML, 14 Cloud) with 7 validated fields | **Achieved** |
| 4 | Responsive UI with safety & resilience | Built React 19 + TS interface with domain check, input limits, 2.5 s timeout, and fallback search | **Achieved** |
| 5 | Automated testing & benchmark proof | Implemented 4 passing `pytest` tests and a 10-query benchmark (100% vs. 60% recall) | **Achieved** |

---

# 6. Project Planning

## 6.1 Gantt Chart
The project progressed steadily across Capstone Project-I and Capstone Project-II:

| Phase / Activity | Weeks 1–2 | Weeks 3–4 | Weeks 5–6 | Weeks 7–8 | Capstone-II Finalization |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Literature Review & Problem Definition | ████ | | | | |
| Dataset Curation & Schema Sync (55 Papers) | ████ | ██ | | | |
| Embedding Model & FAISS `IndexFlatIP` Setup | | ████ | ██ | | |
| React 19 Frontend & Fallback Logic | | | ████ | ██ | |
| FastAPI Async Backend, Caching & Guards | | | | ████ | |
| Automated Testing, Benchmarks & Report Polish | | | | ██ | ████ |

*(Convert this table into a visual bar chart for **Figure 6.1: Gantt Chart of the Project** in Word or Excel.)*

## 6.2 Team Contribution

**Table 6.1: Team Contribution**

| S. No. | Student Name | Roll No. | Contribution |
| :---: | :--- | :--- | :--- |
| 1 | Dhruv | 2K23CSUN01080 | Team Lead & Frontend Development (React UI, backend integration, timeout/fallback flow, score display) |
| 2 | Yogeeta | 2K23CSUN01192 | Frontend Development (React 19 interface, state management, theme persistence, responsive layout) |
| 3 | Raahi Singh | 2K23CSUN01106 | Backend Development (FastAPI microservice, async endpoints, input validation bounds, startup checks) |
| 4 | Chaitanya Dhawan | 2K23CSUN01139 | Backend Development (FAISS `IndexFlatIP` integration, score calibration, in-memory query caching) |
| 5 | B. Siva Nandini | 2K23CSUN01136 | Data Engineering & Presentation (55-paper corpus curation, schema parity, PPT structuring) |
| 6 | Abhishek Gusain | 2K23CSUN01062 | Research Paper (Theoretical formulation, literature review, methodology alignment) |
| 7 | Karthik Reddy | 2K23CSUN01087 | Research Paper (Comparative analysis, evaluation design, benchmark documentation) |

## 6.3 Work Breakdown Structure
```text
WiSearch (CP_CST_022)
├── 1. Research & Planning
│   ├── Literature Survey (TF-IDF, BM25, BERT, SBERT, FAISS)
│   └── Problem Definition & Objective Mapping
├── 2. Data & AI Pipeline
│   ├── 55-Paper Curation & Schema Validation
│   └── all-MiniLM-L6-v2 Embeddings + FAISS IndexFlatIP
├── 3. Full-Stack Application
│   ├── FastAPI Backend (Async Search, Cache, Input Guards)
│   └── React 19 Frontend (Search UI, Topic Check, Offline Fallback)
└── 4. Verification & Documentation
    ├── Automated Pytest Suite & 10-Query Benchmark
    └── Final Report, IEEE Paper & Presentation Deck
```

*(Place as a clean hierarchy diagram for **Figure 6.2: Work Breakdown Structure**.)*

---

# 7. Conclusion and Future Scope

## 7.1 Conclusion
WiSearch demonstrates that solving the vocabulary mismatch problem in academic search does not require massive servers or expensive model training. By pairing a lightweight pre-trained transformer (`all-MiniLM-L6-v2`) with exact **$L_2$-normalized FAISS `IndexFlatIP`** retrieval, an asynchronous FastAPI service, and a clean React interface, the system turns everyday student questions into accurate paper recommendations in roughly **14.2 milliseconds**. All five project objectives were met and confirmed through 4 passing automated tests and a 10-query benchmark where WiSearch achieved **100.0%** retrieval recall compared to **60.0%** for traditional keyword matching.

## 7.2 Limitations
* **Static Corpus Size:** The current dataset is limited to **55 curated papers** without live web crawling or automatic updates from publishers.
* **English-Only Understanding:** The `all-MiniLM-L6-v2` model only understands English queries and does not natively support regional languages.
* **Broad or Ambiguous Queries:** Very short phrases with multiple meanings (such as *"tree search"*) can return papers from different topics unless filtered carefully.
* **Single-Host Local Deployment (`localhost`):** The backend restricts CORS to explicit trusted localhost origins for local evaluation; hosting publicly requires configuring `FRONTEND_ORIGIN` and HTTPS termination.

## 7.3 Future Scope
* **Live Paper Ingestion & Scalable Indexing:** Connect automated pipelines to arXiv/IEEE APIs and upgrade from `IndexFlatIP` to **FAISS `IndexIVFFlat`** once the corpus grows into thousands of papers.
* **Retrieval-Augmented Generation (RAG):** Pair retrieved abstracts with a language model to give concise, citation-backed direct answers to research questions.
* **Two-Stage Cross-Encoder Re-Ranking:** Keep fast FAISS retrieval for the top candidates and add a secondary re-ranker for even sharper top-result ordering.
* **Multilingual Search:** Swap in a multilingual sentence-transformer model so students can search naturally in Hindi and other languages.

---

# References

1. G. Salton and M. J. McGill, *Introduction to Modern Information Retrieval*. New York: McGraw-Hill, 1983.
2. S. Robertson and H. Zaragoza, "The probabilistic relevance framework: BM25 and beyond," *Foundations and Trends in Information Retrieval*, vol. 3, no. 4, pp. 333–389, 2009.
3. A. Vaswani *et al.*, "Attention is all you need," in *Proc. NeurIPS*, vol. 30, 2017.
4. J. Devlin, M.-W. Chang, K. Lee, and K. Toutanova, "BERT: Pre-training of deep bidirectional transformers for language understanding," in *Proc. NAACL-HLT*, 2019, pp. 4171–4186.
5. N. Reimers and I. Gurevych, "Sentence-BERT: Sentence embeddings using siamese BERT-networks," in *Proc. EMNLP-IJCNLP*, 2019, pp. 3982–3992.
6. N. Srivastava, G. Hinton, A. Krizhevsky, I. Sutskever, and R. Salakhutdinov, "Dropout: A simple way to prevent neural networks from overfitting," *J. Mach. Learn. Res.*, vol. 15, pp. 1929–1958, 2014.
7. J. Johnson, M. Douze, and H. Jégou, "Billion-scale similarity search with GPUs," *IEEE Trans. Big Data*, vol. 7, no. 3, pp. 535–547, 2021.
8. N. Thakur, N. Reimers, A. Rücklé, A. Srivastava, and I. Gurevych, "BEIR: A heterogeneous benchmark for zero-shot evaluation of information retrieval models," in *Proc. NeurIPS Datasets and Benchmarks Track*, 2021.

---

# Appendix

* **Source Repository:** `https://github.com/Dhruv-Lohchab/WiSearch`
* **Key Commands to Reproduce:**
  * Build Index: `cd backend && py index_builder.py`
  * Run Backend API: `py main.py` (`http://localhost:8000`)
  * Run Frontend UI: `npm run dev` (`http://localhost:3000`)
  * Run Automated Tests: `cd backend && py -m pytest tests/test_backend.py -v`
  * Run 10-Query Benchmark: `cd backend && py benchmark.py`
* **Key API Endpoints:**
  * `GET /api/health` — Readiness & uptime probe
  * `GET /api/stats` — Model, vector dimensions, index type, and cache count
  * `GET /api/search?query=<text>&top_k=5` — Semantic vector search with calibrated scores
