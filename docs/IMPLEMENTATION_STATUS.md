# CareerPilot — Implementation Status

## Study Library & Hybrid RAG Upgrade (December 2026)

### Root Cause Diagnosed
When searching `"GIS for Public Administration: Basics and Applications"` while targeting IAS, the previous Study Library returned unrelated documents (`Python/ML 29%`, `ACM/IEEE 28%`, `Medical Doctor 33%`). The root causes were:

1. **Missing career context in `/api/rag/query`:** Search only passed `{ query, engine, top_k }`, ignoring the active roadmap's career goal, country, subject, proficiency, and language.
2. **Web fallback bypassed:** `POST /api/rag/query` called `rag_pipeline.retrieve(...)` instead of `retrieve_hybrid(...)`, so Tavily/Wikipedia fallback never triggered when the local KB lacked relevant content.
3. **Permissive threshold + raw score inflation:** `RAG_MIN_SIMILARITY = 0.28` with the 384-dim n-gram hashing embedder allowed unrelated docs sharing stopwords or suffixes to score `0.28–0.33`, which were then formatted directly as misleading `[Relevance 29%]` prefixes.
4. **No BM25 / keyword fusion or reranking:** Pure vector search with character 3-gram hashing matched generic suffixes across unrelated domains.
5. **No relevance validation gate:** There was zero topical or career-alignment rejection check before returning results.
6. **Sparse, untyped knowledge base:** Only 11 short career-requirement summaries existed, with zero IAS/UPSC/GIS study materials and no structured metadata (`content_kind`, `resource_type`, `difficulty_level`, `cost_tier`, `language`, `applicable_careers`, `relevant_topics`).
7. **Frontend gaps:** `LearningResources.jsx` rendered raw `[Relevance XX%]` snippets with no filters, no career-scope toggle, and no honest empty/fallback messaging.

### Fixes Implemented
- **New hybrid retrieval module (`backend/rag/retrieval_utils.py`):**
  - Pure-Python `BM25Okapi` keyword scorer with stopword filtering.
  - Weighted **Reciprocal Rank Fusion (RRF)** combining dense vector rank (ChromaDB/FAISS) and BM25 rank.
  - Optional memory-safe `cross-encoder/ms-marco-MiniLM-L-6-v2` reranker (`RAG_ENABLE_CROSS_ENCODER=true` off Render 512MB tier) with calibrated lexical + semantic + metadata fallback reranker.
  - Strict relevance validation gate (`validate_and_score_candidate`) that rejects unrelated cross-domain documents and never pads results with irrelevant items.
  - Context-aware query builder respecting `scope="active_career"` vs `scope="all_careers"`.
  - Calibrated relevance labels (`Highly relevant`, `Relevant`, `Related`) and human-readable `why_relevant` explanations (raw distances/percentages removed from UI).
- **Upgraded RAG pipeline (`backend/rag/pipeline.py`):**
  - Dimension check on loaded FAISS index (`d == 384`) and explicit L2 vector normalization for cosine / inner-product consistency.
  - Syncs new seed study resources automatically on startup without overwriting user-uploaded documents.
  - `retrieve_study_resources(...)` performs Dense + BM25 → RRF → Metadata Filter → Rerank → Relevance Gate → Multi-Query Web Fallback (cached in SQLite) → Re-retrieve & Validate.
  - Short-lived in-memory result cache (5 min TTL) invalidated on ingestion.
- **Expanded authoritative knowledge base (`backend/rag/knowledge_base.py`):**
  - Clearly separates `content_kind: "career_requirement"` from `"study_resource"`.
  - Added authoritative, publicly accessible study resources across IAS/Public Administration/GIS (ISRO Bhuvan, IIRS, NRSC, UPSC, IGNOU eGyanKosh, SWAYAM/NPTEL, NCERT, Open Government Data India), Graphic Design, and enriched metadata on existing resources.
- **Upgraded web fallback (`backend/rag/dynamic_search.py`):**
  - Added authoritative Indian and global educational portals (`upsc.gov.in`, `isro.gov.in`, `nrsc.gov.in`, `iirs.gov.in`, `bhuvan.nrsc.gov.in`, `ncert.nic.in`, `ignou.ac.in`, `egyankosh.ac.in`, `nptel.ac.in`, `swayam.gov.in`, `data.gov.in`, `who.int`, `arxiv.org`, etc.).
  - Added `search_multi(...)` for targeted multi-query fallback with URL deduplication and inferred resource metadata.
- **Upgraded API (`backend/app.py`):**
  - `POST /api/rag/query` accepts career context, filters (`subject`, `resource_type`, `difficulty_level`, `cost_tier`, `language`, `scope`, `allow_web_search`) and returns structured relevance metadata without raw percentages.
- **Upgraded Study Library UI (`frontend/src/pages/LearningResources.jsx`, `frontend/src/services/api.js`, `frontend/src/context/CareerContext.jsx`):**
  - Automatically passes active roadmap context, adds **For \<career\> / All Careers** toggle, filters (Subject, Type, Level, Cost, Language), clean resource cards with **Why it fits** explanations and **Open Resource** buttons, duplicate-request guard, and honest empty/fallback messaging.

### Verification & Evaluation Metrics
Executed `backend/tests/test_rag_retrieval.py` (with `RAG_EMBEDDING_BACKEND=lightweight`, matching Render 512MB runtime):

| Metric | Result |
| --- | --- |
| Evaluation queries | 11 (across IAS, IPS, Doctor, Lawyer, CA, Quantum, ML, Pilot, Civil Eng, Graphic Design, Photography) |
| **Precision@5** | `0.721` |
| **Recall@5** | `1.000` |
| **MRR** | `1.000` |
| **nDCG@5** | `0.993` |
| **Forbidden/irrelevant rejection rate** | `1.000` (`0 / 27` cross-domain leaks) |
| **Average search latency** | `29.4 ms` |
| IAS GIS regression test | Passed (ISRO Bhuvan/IIRS/NRSC/SWAYAM returned; 0 Medical/ML/CS leaks) |
| No-match rejection test | Passed (returned `0` results) |
| Empty KB web fallback test | Passed (multi-query fallback triggered & ingested) |
| Metadata filter test | Passed (`resource_type=Course`, `cost_tier=Free`) |
| Frontend `npm run lint` | `0` errors (`9` pre-existing warnings) |
| Frontend `npm run build` | Passed (`1.76s`) |

### Remaining Limitations
- Cross-encoder neural reranking (`cross-encoder/ms-marco-MiniLM-L-6-v2`) is disabled by default on Render’s 512MB tier to prevent out-of-memory crashes; the calibrated lexical + semantic + metadata reranker runs in its place unless `RAG_ENABLE_CROSS_ENCODER=true`.
- Live Tavily API quality depends on the `TAVILY_API_KEY` environment variable configured on Render; when unset or failing, the backend falls back to the public Wikipedia API.
- The local seed KB uses top-level authoritative portal URLs (e.g., `bhuvan.nrsc.gov.in`, `iirs.gov.in`, `swayam.gov.in`); deeper course/PDF pages are discovered dynamically via Tavily when configured.
- End-to-end live browser testing against the deployed Render backend after deployment has not yet been run.
