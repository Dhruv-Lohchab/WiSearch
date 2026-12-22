# Module 6: The User Interface — Frontend Architecture with React 19

**Document Version:** 1.0.0  
**Project:** WiSearch (Intelligent Semantic Search Engine)  
**Target Audience:** Development Team & Evaluation Panel

---

## 6.1 The Presentation Philosophy & Visual Design

Traditional search engine interfaces are often visually sterile or cluttered with unnecessary sidebars, ads, and complex filter menus. 

WiSearch adopted a **human-centered, editorial design philosophy**:
* **Minimalist Search Focus:** The landing page presents a single, centered search bar with rotating placeholder suggestions, keeping cognitive load low.
* **Muted Earthy Palette:** We chose warm terracotta (`#9A3412`), warm stone gray (`#78716C`), and soft bone backgrounds (`#F7F5F0`) paired with deep stone dark mode (`#1C1917`). This avoids generic blue/gray enterprise tropes.
* **Editorial Typography:** We paired **Playfair Display** (an elegant serif typeface for headings and branding) with **Inter** (a crisp sans-serif typeface for abstract readability and UI labels).
* **Glassmorphism:** Navigation bars and search containers utilize backdrop blur (`backdrop-filter: blur(12px)`) and subtle border strokes to produce an elevated, tactile glass effect.

---

## 6.2 The Frontend Finite State Machine

In [App.tsx](file:///c:/Important%20Files/Work/Antigravity%20Folder/WiSearch-main/App.tsx), the entire UI lifecycle is modeled as a formal **Finite State Machine (FSM)** governed by the `SearchState` enum, protected by a monotonic `activeRequestIdRef` to eliminate stale-promise race conditions when users clear or re-submit searches:

```
                            FRONTEND SEARCH STATE MACHINE
                            
                                  ┌─────────────┐
                                  │    IDLE     │
                                  └──────┬──────┘
                                         │ (User Submits Query)
                                         ▼
                                 ┌───────────────┐
                     ┌───────────┤   SEARCHING   ├───────────┐
                     │           └───────┬───────┘           │
      (Out of Domain)│                   │(Query Complete)   │(API Failure)
                     ▼                   ▼                   ▼
            ┌─────────────────┐  ┌───────────────┐   ┌───────────────┐
            │  INVALID_QUERY  │  │    RESULTS    │   │     ERROR     │
            └─────────────────┘  └───────┬───────┘   └───────────────┘
                                         │ (0 Matches Found)
                                         ▼
                                 ┌───────────────┐
                                 │  NO_RESULTS   │
                                 └───────────────┘
```

1. **`IDLE`:** Hero title ("Research Reimagined") is displayed prominently; search bar is centered in the viewport.
2. **`SEARCHING`:** Hero title shrinks and fades out; search bar smoothly translates upward via Framer Motion; progress indicator begins animating.
3. **`RESULTS`:** Search results mount smoothly with staggered entry animations (`animationDelay: rank * 100ms`).
4. **`INVALID_QUERY`:** Triggered when the domain filter intercepts queries unrelated to computer science. Displays a friendly guidance card.
5. **`NO_RESULTS`:** Displayed if no relevant literature passes threshold scoring.
6. **`ERROR`:** Renders a dedicated error message and recovery action whenever an unexpected runtime exception occurs, plus a `Retry` option on startup validation errors.

---

## 6.3 Domain Relevance Filter (`isDomainRelevant`)

In [utils/searchLogic.ts](file:///c:/Important%20Files/Work/Antigravity%20Folder/WiSearch-main/utils/searchLogic.ts), we implemented an intelligent client-side domain validation layer aligned with the backend (`minLength >= 2`, `maxLength = 400`).

### Why Filter Queries on the Client?
Neural vector inference requires CPU/GPU resources. If users type nonsensical or irrelevant queries (e.g., *"how to bake a chocolate cake"* or *"where is Paris"*), processing them through Sentence Transformers wastes computing power.

### Key Rules
* **Minimum 2-Character Support:** Queries like `"ai"` and `"ml"` pass directly, matching the backend `min_length=2` contract.
* **Core CS Acronyms Included:** Technical shorthand present in our corpus (`cnn`, `rnn`, `gan`, `llm`, `rag`, `svm`, `lstm`, `ppo`, `rl`) is recognized accurately.
* **Safe Word & Morphological Matching:** Eliminates arbitrary 4-character prefix false positives while matching legitimate plurals, verb tenses, and exact paper titles/abstract terms.
* **Instant Feedback & Honest Telemetry:** Invalid queries are rejected in **under 1 millisecond**, and result headers clearly indicate whether results came from **`FastAPI + FAISS`** (with measured latency) or **`Offline Backup Mode`**.

---

## 6.4 Dynamic Score & Safe Link Rendering (`PaperCard.tsx`)

In [components/PaperCard.tsx](file:///c:/Important%20Files/Work/Antigravity%20Folder/WiSearch-main/components/PaperCard.tsx), each returned paper renders a calibrated relevance badge and validates `paper.url` via `isSafeHttpUrl()` (`http:` / `https:` protocol allowlist) before rendering clickable links, while allowing users to freely select and copy abstract text.

```typescript
const rawScore = paper.relevanceScore ?? 0;
// Accurately clamp score between 0% and 100%
const displayScore = Math.min(100, Math.max(0, Math.round(rawScore)));
```

### Visual Anatomy of a Paper Card
Each result card displays 6 critical metadata elements:
1. **Domain Pill:** Categorical badge (`AI/NLP`, `Machine Learning`, `Cloud Computing`).
2. **Publication Year:** Explicit chronological context.
3. **Relevance Badge:** Exact calculated cosine similarity percentage (e.g., `92% match`).
4. **Title (Hyperlinked):** Direct clickable link opening the original arXiv / publisher paper in a new tab.
5. **Abstract Excerpt:** 3-line clamped summary of the paper's findings.
6. **Lead Author Avatar:** Author initial avatar with full author attribution.

---

## 6.5 Enterprise State Hygiene & Persistence

1. **Theme Persistence (`localStorage`):**  
   User preferences (Dark vs. Light mode) are saved to `localStorage.getItem('wisearch_theme')`. When a user toggles dark mode and refreshes the page, the screen remembers their preference without flashing white.
2. **Session-Aware Splash Screen (`sessionStorage`):**  
   The initial branding animation only plays on the user's first visit per browser session (`sessionStorage.getItem('wisearch_intro_seen')`). Subsequent refreshes launch directly to the search bar.
3. **Timer Memory Leak Prevention (`useRef`):**  
   The search progress interval is held in a mutable ref (`searchTimerRef.current`). When a new search begins, any in-flight timer is immediately canceled, preventing race conditions and detached DOM memory leaks.
