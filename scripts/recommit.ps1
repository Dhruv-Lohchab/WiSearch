# WiSearch - Professional Staged Commit Script
# Formats Git commit history into 7 logical, enterprise-grade engineering phases.

$ErrorActionPreference = "Stop"

# Ensure Git is discoverable in PATH
if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
    $env:PATH = "C:\Program Files\Git\cmd;$env:PATH"
}

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "  WiSearch: Professional Staged Commit Automation" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

# Ensure branch is main
git branch -M main

# Helper function to commit with status output
function Run-Commit {
    param(
        [string]$StepName,
        [string[]]$Files,
        [string]$Title,
        [string]$Body
    )

    Write-Host "`n[$StepName] Staging files..." -ForegroundColor Yellow
    foreach ($f in $Files) {
        git add $f
        Write-Host "  + Staged: $f" -ForegroundColor DarkGray
    }

    $commitMessage = "$Title`n`n$Body"
    git commit -m $commitMessage
    Write-Host "[$StepName] Committed successfully!" -ForegroundColor Green
}

# -------------------------------------------------------------
# Commit 1: Project Scaffolding & Configuration
# -------------------------------------------------------------
Run-Commit `
    -StepName "1/7 Scaffolding" `
    -Files @(
        ".gitignore",
        "package.json",
        "package-lock.json",
        "tsconfig.json",
        "vite.config.ts",
        "metadata.json",
        "index.html",
        "index.css",
        "scripts/recommit.ps1"
    ) `
    -Title "chore(init): initialize project structure, vite build config, and base dependencies" `
    -Body "Setup Vite + React 19 + TypeScript build pipeline, CSS custom property design tokens, and base application shell."

# -------------------------------------------------------------
# Commit 2: Data Engineering & Corpus Curation
# -------------------------------------------------------------
Run-Commit `
    -StepName "2/7 Data Engineering" `
    -Files @(
        "data/papers.csv",
        "data/papers.json",
        "data/papers.ts",
        "data/research_papers.csv",
        "backend/research_papers.csv"
    ) `
    -Title "feat(data): curate and synchronize 55-paper multi-domain academic corpus" `
    -Body "Consolidate 55 academic papers across AI/ML, NLP, Computer Vision, Cybersecurity, and Distributed Systems with unified schemas across CSV, JSON, and TypeScript."

# -------------------------------------------------------------
# Commit 3: Vector Embeddings & Offline Index Pipeline
# -------------------------------------------------------------
Run-Commit `
    -StepName "3/7 ML Pipeline" `
    -Files @(
        "backend/requirements.txt",
        "backend/index_builder.py",
        "backend/papers_index.faiss"
    ) `
    -Title "feat(ml): implement all-MiniLM-L6-v2 embeddings and FAISS IndexFlatIP pipeline" `
    -Body "Extract 384-dimensional dense semantic vectors with unit L2 normalization and generate FAISS inner product index for SIMD cosine retrieval."

# -------------------------------------------------------------
# Commit 4: High-Performance FastAPI Search Service
# -------------------------------------------------------------
Run-Commit `
    -StepName "4/7 Backend Service" `
    -Files @(
        "backend/main.py"
    ) `
    -Title "feat(backend): implement asynchronous FastAPI service with LRU query caching" `
    -Body "Implement non-blocking model inference via asyncio.to_thread, Pydantic input bounds, self-healing index bootstrap, and affine score calibration."

# -------------------------------------------------------------
# Commit 5: React UI Components & Client-Side Hybrid Search
# -------------------------------------------------------------
Run-Commit `
    -StepName "5/7 Frontend UI" `
    -Files @(
        "types.ts",
        "utils/searchLogic.ts",
        "components/SearchBar.tsx",
        "components/PaperCard.tsx",
        "components/IntroAnimation.tsx",
        "components/ArchitectureGuide.tsx",
        "components/AboutUs.tsx",
        "App.tsx",
        "index.tsx"
    ) `
    -Title "feat(frontend): build responsive modern interface with client fallback & architecture modal" `
    -Body "Add search bar with real-time domain filtering, glassmorphic paper cards with calibrated relevance badges, architecture modal, and session-cached intro."

# -------------------------------------------------------------
# Commit 6: Automated Testing & Benchmarking Suite
# -------------------------------------------------------------
Run-Commit `
    -StepName "6/7 Tests & Benchmarks" `
    -Files @(
        "backend/tests/test_backend.py",
        "backend/benchmark.py"
    ) `
    -Title "test: add comprehensive pytest suite and traditional vs semantic benchmark" `
    -Body "Add automated tests verifying dataset integrity, 384-d L2 unit norms, score calibration, and API response contracts. Add 10-query benchmark proving 100% semantic recall vs 60% keyword search recall."

# -------------------------------------------------------------
# Commit 7: Project Documentation & Architectural Guides
# -------------------------------------------------------------
Run-Commit `
    -StepName "7/7 Documentation" `
    -Files @(
        "README.md",
        "docs/modules/Module_01_The_Genesis_and_Problem.md",
        "docs/modules/Module_02_Data_Engineering_and_Corpus.md",
        "docs/modules/Module_03_The_AI_Brain_and_Embeddings.md",
        "docs/modules/Module_04_Vector_Indexing_and_FAISS_Math.md",
        "docs/modules/Module_05_FastAPI_Backend_Architecture.md",
        "docs/modules/Module_06_React_Frontend_Architecture.md",
        "docs/modules/Module_07_Testing_Benchmarks_and_Metrics.md",
        "docs/modules/Module_08_Viva_Defense_and_Evaluator_Pitch.md",
        "docs/modules/README.md"
    ) `
    -Title "docs: author comprehensive 8-module architectural handbook and master README" `
    -Body "Complete documentation covering mathematical foundations, data engineering, backend/frontend internals, test results, and viva defense guidelines."

Write-Host "`n==========================================================" -ForegroundColor Green
Write-Host "  All 7 commits created successfully!" -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Green
Write-Host "`nTo push all commits to GitHub, run:" -ForegroundColor Cyan
Write-Host "  git push -u origin main --force`n" -ForegroundColor Yellow
