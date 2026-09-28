# WiSearch Project Knowledge Base & Module Directory

Welcome to the complete, modular technical documentation for **WiSearch (Intelligent Semantic Search Engine)**.

This directory contains **8 comprehensive architectural and viva defense documents** covering the entire lifecycle of the project from conception to panel defense:

---

## Document Index & Reading Sequence

| Module | Document Title | Primary Focus & Coverage |
| :--- | :--- | :--- |
| **[Module 1](./Module_01_The_Genesis_and_Problem.md)** | **The Genesis & Problem Statement** | Literature review dilemmas, Vocabulary Mismatch definition, and why BM25/TF-IDF fail. |
| **[Module 2](./Module_02_Data_Engineering_and_Corpus.md)** | **Data Engineering & Corpus Curation** | 55-paper domain distribution, 7-field schema, triple-format sync, and semantic prompt salience. |
| **[Module 3](./Module_03_The_AI_Brain_and_Embeddings.md)** | **The AI Brain & Embeddings** | Vector embeddings, NLP evolution, all-MiniLM-L6-v2 architecture, Bi-Encoder vs Cross-Encoder, and mean pooling math. |
| **[Module 4](./Module_04_Vector_Indexing_and_FAISS_Math.md)** | **Vector Indexing & FAISS Math** | FAISS C++ acceleration, unit hypersphere L2-normalization, Inner Product Cosine identity, and score calibration. |
| **[Module 5](./Module_05_FastAPI_Backend_Architecture.md)** | **FastAPI Backend Architecture** | Asynchronous REST microservice, threadpool offloading, self-healing startup, in-memory LRU cache, and API specs. |
| **[Module 6](./Module_06_React_Frontend_Architecture.md)** | **React Frontend Architecture** | React 19 SPA, Finite State Machine, client-side domain guardrail, Framer Motion, and state persistence. |
| **[Module 7](./Module_07_Testing_Benchmarks_and_Metrics.md)** | **Testing, Benchmarks & Metrics** | Automated pytest suite (4 fixtures), empirical benchmark (60% vs 100%), and formal IR metrics (P@K, MRR, Latency). |
| **[Module 8](./Module_08_Viva_Defense_and_Evaluator_Pitch.md)** | **Viva Defense & Evaluator Pitch** | 3-minute opening pitch, scripted live demo queries, 7-member contribution matrix, and hostile question defense. |

---

### How to Use These Documents
1. **For Team Study:** Share these markdown files with all 7 team members so everyone understands the entire system end-to-end.
2. **For Review 3 Slides:** Copy text, comparison tables, and architecture diagrams directly into your presentation deck.
3. **To Convert to PDF or DOCX:**
   - In **VS Code:** Install the *Markdown PDF* extension, right-click any module file, and select **Markdown PDF: Export (pdf)** or **(docx)**.
   - In **Microsoft Word:** Open Word $\to$ File Open $\to$ select any `.md` file $\to$ Save as `.docx` or `.pdf`.
