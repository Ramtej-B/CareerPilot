from __future__ import annotations

import hashlib
import json
import logging
import os
import time
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Any

import numpy as np

from config import (
    CHROMA_PERSIST_DIR,
    FAISS_INDEX_DIR,
    RAG_CACHE_TTL_DAYS,
    RAG_ENABLE_WEB_FALLBACK,
    RAG_MIN_LOCAL_HITS,
    RAG_MIN_SIMILARITY,
)
from db.database import CareerDatabase
from rag.dynamic_search import (
    DynamicWebSearcher,
    evaluate_regional_match,
    evaluate_source_authority,
    sanitize_untrusted_text,
    validate_source_url,
)
from rag.embeddings import EmbeddingProvider
from rag.knowledge_base import SEED_KNOWLEDGE_DOCUMENTS
from rag.retrieval_utils import (
    BM25Index,
    OptionalCrossEncoderReranker,
    build_contextual_query,
    build_web_search_queries,
    evaluate_career_alignment,
    reciprocal_rank_fusion,
    validate_and_score_candidate,
)
from schemas.career import SourceReference

logger = logging.getLogger(__name__)

# Fast lookup for seed metadata so existing SQLite registries gain full metadata cleanly
_SEED_META_BY_ID: dict[str, dict[str, Any]] = {d["id"]: d for d in SEED_KNOWLEDGE_DOCUMENTS}
_SEED_META_BY_TITLE: dict[str, dict[str, Any]] = {
    d["title"].strip().lower(): d for d in SEED_KNOWLEDGE_DOCUMENTS
}


def chunk_text(text: str, chunk_size: int = 500, overlap: int = 80) -> list[str]:
    words = text.split()
    if not words:
        return []
    if len(words) <= chunk_size:
        return [" ".join(words)]

    chunks: list[str] = []
    step = max(chunk_size - overlap, 50)
    for start in range(0, len(words), step):
        segment = " ".join(words[start : start + chunk_size])
        if segment:
            chunks.append(segment)
        if start + chunk_size >= len(words):
            break
    return chunks


class DualVectorRAGPipeline:
    """
    Hybrid Retrieval-Augmented Generation pipeline powered by:
    - Hugging Face sentence-transformers/all-MiniLM-L6-v2 (or lightweight-384 on Render 512MB)
    - ChromaDB persistent vector store + FAISS similarity index
    - Pure-Python BM25Okapi keyword retrieval
    - Weighted Reciprocal Rank Fusion (RRF)
    - Optional Cross-Encoder reranking + strict relevance validation gate
    - Dynamic multi-query web search fallback (Tavily / Wikipedia)
    """

    def __init__(
        self,
        db: CareerDatabase,
        embedder: EmbeddingProvider | None = None,
        chroma_dir: Path = CHROMA_PERSIST_DIR,
        faiss_dir: Path = FAISS_INDEX_DIR,
        web_searcher: DynamicWebSearcher | None = None,
        enable_seed: bool = True,
    ) -> None:
        self.db = db
        self.embedder = embedder or EmbeddingProvider()
        self.web_searcher = web_searcher or DynamicWebSearcher()
        self.reranker = OptionalCrossEncoderReranker()
        self.chroma_dir = Path(chroma_dir)
        self.faiss_dir = Path(faiss_dir)
        self.chroma_dir.mkdir(parents=True, exist_ok=True)
        self.faiss_dir.mkdir(parents=True, exist_ok=True)
        self._enable_seed = enable_seed

        self._chroma_collection = None
        self._faiss_index = None
        self._faiss_records: list[dict[str, Any]] = []
        self._rich_meta: dict[str, dict[str, Any]] = {}
        self._search_cache: dict[str, tuple[float, dict[str, Any]]] = {}
        self._initialized = False

    def _init_stores(self) -> None:
        if self._initialized:
            return

        # 1. Initialize ChromaDB (skipped on Render 512MB tier unless explicitly enabled)
        enable_chroma = os.environ.get("RAG_ENABLE_CHROMADB", "auto").strip().lower()
        is_render = os.environ.get("RENDER", "").strip().lower() == "true"
        if enable_chroma == "false" or (enable_chroma == "auto" and is_render):
            self._chroma_collection = None
        else:
            try:
                import chromadb

                client = chromadb.PersistentClient(path=str(self.chroma_dir))
                self._chroma_collection = client.get_or_create_collection(
                    name="careerpilot_knowledge",
                    metadata={"hnsw:space": "cosine"},
                    embedding_function=None,
                )
            except Exception as exc:
                logger.warning("ChromaDB unavailable: %s", exc)
                self._chroma_collection = None

        # 2. Initialize FAISS index from disk if available (verify dimension = 384)
        faiss_index_file = self.faiss_dir / "careerpilot.index"
        faiss_meta_file = self.faiss_dir / "metadata.json"
        try:
            import faiss

            if faiss_index_file.exists() and faiss_meta_file.exists():
                loaded_index = faiss.read_index(str(faiss_index_file))
                if int(loaded_index.d) == 384:
                    self._faiss_index = loaded_index
                    self._faiss_records = json.loads(
                        faiss_meta_file.read_text(encoding="utf-8")
                    )
                else:
                    logger.warning(
                        "FAISS index dimension mismatch (%s != 384); resetting index.",
                        loaded_index.d,
                    )
                    self._faiss_index = faiss.IndexFlatIP(384)
                    self._faiss_records = []
            else:
                self._faiss_index = faiss.IndexFlatIP(384)
                self._faiss_records = []
        except Exception as exc:
            logger.warning("FAISS unavailable: %s", exc)
            self._faiss_index = None
            self._faiss_records = []

        self._initialized = True

        # Ensure seed documents are present and upgraded with new study resources
        if self._enable_seed:
            self._sync_seed_defaults()

    def _sync_seed_defaults(self) -> int:
        existing_ids = {d["id"] for d in self.db.list_knowledge_documents()}
        added = 0
        today = date.today().isoformat()
        for doc in SEED_KNOWLEDGE_DOCUMENTS:
            self._rich_meta[doc["id"]] = doc
            if doc["id"] in existing_ids:
                continue
            try:
                self.ingest_document(
                    doc_id=doc["id"],
                    title=doc["title"],
                    content=doc["content"],
                    source_url=doc.get("source_url", ""),
                    publisher=doc.get("publisher", ""),
                    publication_date=doc.get("publication_date", ""),
                    geographical_applicability=doc.get(
                        "geographical_applicability", "Global"
                    ),
                    retrieval_date=today,
                    domain=doc.get("domain", "general"),
                    verified=bool(doc.get("verified", False)),
                    description=doc.get("description", ""),
                    resource_type=doc.get("resource_type", "Article"),
                    difficulty_level=doc.get("difficulty_level", "Beginner"),
                    language=doc.get("language", "English"),
                    cost_tier=doc.get("cost_tier", "Free"),
                    content_kind=doc.get("content_kind", "study_resource"),
                    applicable_careers=doc.get("applicable_careers", []),
                    relevant_topics=doc.get("relevant_topics", []),
                )
                added += 1
            except Exception as exc:
                logger.warning("Skipping seed document %s: %s", doc["id"], exc)
        return added

    def _persist_faiss(self) -> None:
        if self._faiss_index is None:
            return
        try:
            import faiss

            faiss.write_index(
                self._faiss_index, str(self.faiss_dir / "careerpilot.index")
            )
            (self.faiss_dir / "metadata.json").write_text(
                json.dumps(self._faiss_records, ensure_ascii=False, indent=2),
                encoding="utf-8",
            )
        except Exception as exc:
            logger.warning("Failed to persist FAISS index: %s", exc)

    def seed_defaults(self) -> int:
        return self._sync_seed_defaults()

    def _normalize_meta(self, meta: dict[str, Any]) -> dict[str, Any]:
        """Enrich stored metadata with seed defaults and consistent list/string fields."""
        doc_id = str(meta.get("doc_id", ""))
        title = str(meta.get("title", "")).strip()
        seed = self._rich_meta.get(doc_id) or _SEED_META_BY_ID.get(doc_id) or _SEED_META_BY_TITLE.get(title.lower(), {})

        def _as_list(val: Any) -> list[str]:
            if isinstance(val, list):
                return [str(v) for v in val if str(v).strip()]
            if isinstance(val, str) and val.strip():
                return [v.strip() for v in val.split(",") if v.strip()]
            return []

        return {
            "doc_id": doc_id,
            "title": title or str(seed.get("title", "Study Resource")),
            "description": str(meta.get("description") or seed.get("description") or ""),
            "source_url": str(meta.get("source_url") or seed.get("source_url") or ""),
            "publisher": str(meta.get("publisher") or seed.get("publisher") or ""),
            "publication_date": str(meta.get("publication_date") or seed.get("publication_date") or ""),
            "geographical_applicability": str(
                meta.get("geographical_applicability") or seed.get("geographical_applicability") or "Global"
            ),
            "retrieval_date": str(meta.get("retrieval_date") or date.today().isoformat()),
            "domain": str(meta.get("domain") or seed.get("domain") or "general"),
            "verified": bool(meta.get("verified", seed.get("verified", False))),
            "authority_score": float(meta.get("authority_score", 0.75 if meta.get("verified") else 0.5)),
            "resource_type": str(meta.get("resource_type") or seed.get("resource_type") or "Article"),
            "difficulty_level": str(meta.get("difficulty_level") or seed.get("difficulty_level") or "Intermediate"),
            "language": str(meta.get("language") or seed.get("language") or "English"),
            "cost_tier": str(meta.get("cost_tier") or seed.get("cost_tier") or "Unverified"),
            "content_kind": str(meta.get("content_kind") or seed.get("content_kind") or "study_resource"),
            "applicable_careers": _as_list(meta.get("applicable_careers") or seed.get("applicable_careers")),
            "relevant_topics": _as_list(meta.get("relevant_topics") or seed.get("relevant_topics")),
        }

    def ingest_document(
        self,
        title: str,
        content: str,
        source_url: str = "",
        publisher: str = "User / Uploaded Material",
        publication_date: str = "",
        geographical_applicability: str = "Global",
        retrieval_date: str | None = None,
        domain: str = "general",
        verified: bool = False,
        doc_id: str | None = None,
        authority_score: float | None = None,
        expires_at: str = "",
        is_dynamic: bool = False,
        description: str = "",
        resource_type: str = "Article",
        difficulty_level: str = "Intermediate",
        language: str = "English",
        cost_tier: str = "Unverified",
        content_kind: str = "study_resource",
        applicable_careers: list[str] | None = None,
        relevant_topics: list[str] | None = None,
    ) -> dict[str, Any]:
        self._init_stores()
        cleaned_content = sanitize_untrusted_text(content, max_chars=20000)
        if not cleaned_content:
            raise ValueError("Document content cannot be empty.")

        if source_url and not validate_source_url(source_url):
            source_url = ""

        if authority_score is None:
            computed_auth, auth_verified = evaluate_source_authority(source_url, publisher)
            authority_score = computed_auth
            verified = bool(verified or auth_verified)

        if not doc_id:
            dup = self.db.find_duplicate_document(source_url=source_url, content=cleaned_content)
            if dup:
                return {
                    "doc_id": dup["id"],
                    "title": dup["title"],
                    "chunks_indexed": 0,
                    "verified": verified,
                    "deduplicated": True,
                }

        resolved_date = retrieval_date or date.today().isoformat()
        resolved_id = doc_id or (
            "doc-"
            + hashlib.sha256(f"{title}:{cleaned_content[:120]}".encode("utf-8")).hexdigest()[:12]
        )

        clean_desc = sanitize_untrusted_text(description, max_chars=260) or cleaned_content[:220]
        careers_list = [str(c).strip() for c in (applicable_careers or []) if str(c).strip()]
        topics_list = [str(t).strip() for t in (relevant_topics or []) if str(t).strip()]

        chunks = chunk_text(cleaned_content)
        embeddings = self.embedder.embed_texts(chunks)
        # Ensure L2 normalization for cosine/inner-product consistency
        norms = np.linalg.norm(embeddings, axis=1, keepdims=True)
        norms[norms == 0] = 1.0
        embeddings = (embeddings / norms).astype("float32")

        chunk_ids = [f"{resolved_id}__chunk_{i}" for i in range(len(chunks))]
        metadatas = [
            {
                "doc_id": resolved_id,
                "title": title,
                "description": clean_desc,
                "source_url": source_url,
                "publisher": publisher,
                "publication_date": publication_date or resolved_date,
                "geographical_applicability": geographical_applicability or "Global",
                "retrieval_date": resolved_date,
                "domain": domain,
                "verified": bool(verified),
                "authority_score": float(authority_score),
                "resource_type": resource_type,
                "difficulty_level": difficulty_level,
                "language": language,
                "cost_tier": cost_tier,
                "content_kind": content_kind,
                # ChromaDB requires scalar metadata values
                "applicable_careers": ", ".join(careers_list),
                "relevant_topics": ", ".join(topics_list),
            }
            for _ in chunks
        ]

        self._rich_meta[resolved_id] = {
            **metadatas[0],
            "applicable_careers": careers_list,
            "relevant_topics": topics_list,
        }

        if self._chroma_collection is not None:
            self._chroma_collection.upsert(
                ids=chunk_ids,
                embeddings=embeddings.tolist(),
                documents=chunks,
                metadatas=metadatas,
            )

        if self._faiss_index is not None:
            existing_ids = {r["chunk_id"] for r in self._faiss_records}
            new_vectors = []
            for cid, text_chunk, meta, vec in zip(
                chunk_ids, chunks, metadatas, embeddings
            ):
                if cid not in existing_ids:
                    new_vectors.append(vec)
                    self._faiss_records.append(
                        {
                            "chunk_id": cid,
                            "document": text_chunk,
                            "metadata": meta,
                        }
                    )
            if new_vectors:
                self._faiss_index.add(np.asarray(new_vectors, dtype="float32"))
                self._persist_faiss()

        self.db.register_knowledge_document(
            doc_id=resolved_id,
            title=title,
            content=cleaned_content,
            source_url=source_url,
            publisher=publisher,
            publication_date=publication_date or resolved_date,
            geographical_applicability=geographical_applicability or "Global",
            retrieval_date=resolved_date,
            domain=domain,
            verified=verified,
            chunk_count=len(chunks),
            authority_score=float(authority_score),
            expires_at=expires_at,
            is_dynamic=is_dynamic,
        )

        # Invalidate in-memory search cache after new ingestion
        self._search_cache.clear()

        return {
            "doc_id": resolved_id,
            "title": title,
            "chunks_indexed": len(chunks),
            "verified": verified,
            "authority_score": float(authority_score),
            "deduplicated": False,
        }

    def _purge_expired(self) -> None:
        expired_ids = self.db.purge_expired_knowledge_documents()
        if expired_ids and self._chroma_collection is not None:
            for doc_id in expired_ids:
                try:
                    self._chroma_collection.delete(where={"doc_id": doc_id})
                except Exception as exc:
                    logger.debug("Chroma delete expired doc %s skipped: %s", doc_id, exc)

    def _collect_local_corpus(self, engine: str) -> list[dict[str, Any]]:
        """Collect all unique indexed chunks from ChromaDB and/or FAISS for BM25 + metadata filtering."""
        by_chunk_id: dict[str, dict[str, Any]] = {}

        if engine in ("chromadb", "hybrid") and self._chroma_collection is not None:
            try:
                count = self._chroma_collection.count()
                if count > 0:
                    res = self._chroma_collection.get(include=["documents", "metadatas"])
                    for cid, doc, meta in zip(
                        res.get("ids", []), res.get("documents", []), res.get("metadatas", [])
                    ):
                        by_chunk_id[cid] = {
                            "chunk_id": cid,
                            "document": doc or "",
                            "metadata": self._normalize_meta(meta or {}),
                            "engine": "chromadb",
                        }
            except Exception as exc:
                logger.debug("Chroma corpus scan skipped: %s", exc)

        if (engine in ("faiss", "hybrid") or not by_chunk_id) and self._faiss_records:
            for rec in self._faiss_records:
                cid = rec.get("chunk_id", "")
                if cid and cid not in by_chunk_id:
                    by_chunk_id[cid] = {
                        "chunk_id": cid,
                        "document": rec.get("document", ""),
                        "metadata": self._normalize_meta(rec.get("metadata", {})),
                        "engine": "faiss",
                    }

        return list(by_chunk_id.values())

    def _matches_filters(
        self,
        meta: dict[str, Any],
        resource_type: str = "",
        difficulty_level: str = "",
        language: str = "",
        cost_tier: str = "",
        subject: str = "",
        content_kind: str = "",
    ) -> bool:
        if resource_type and resource_type.lower() != "all":
            if meta.get("resource_type", "").lower() != resource_type.lower():
                return False
        if difficulty_level and difficulty_level.lower() != "all":
            if meta.get("difficulty_level", "").lower() != difficulty_level.lower():
                return False
        if language and language.lower() != "all":
            if meta.get("language", "").lower() != language.lower():
                return False
        if cost_tier and cost_tier.lower() != "all":
            if cost_tier.lower() == "free":
                if "free" not in meta.get("cost_tier", "").lower():
                    return False
            elif meta.get("cost_tier", "").lower() != cost_tier.lower():
                return False
        if content_kind and content_kind.lower() != "all":
            if meta.get("content_kind", "").lower() != content_kind.lower():
                return False
        if subject and subject.strip():
            subj_l = subject.strip().lower()
            haystack = f"{meta.get('domain', '')} {meta.get('title', '')} {' '.join(meta.get('relevant_topics', []))}".lower()
            if subj_l not in haystack:
                return False
        return True

    def _run_hybrid_local_pass(
        self,
        raw_query: str,
        contextual_query: str,
        top_k: int,
        engine: str,
        country: str,
        career_goal: str,
        scope: str,
        filters: dict[str, str],
    ) -> tuple[list[dict[str, Any]], int]:
        """Run Dense Vector + BM25 -> RRF -> Reranker -> Relevance Validation Gate."""
        corpus = self._collect_local_corpus(engine)
        if not corpus:
            return [], 0

        # 1. Embed query (L2 normalized)
        query_vec = None
        try:
            qv = self.embedder.embed_query(contextual_query)
            norm = float(np.linalg.norm(qv))
            query_vec = (qv / norm).astype("float32") if norm > 0 else qv.astype("float32")
        except Exception as exc:
            logger.warning("RAG query embedding failed: %s", exc)

        # 2. Dense vector similarities mapped by chunk_id
        vec_sim_map: dict[str, float] = {}
        vec_engine_map: dict[str, str] = {}
        candidate_k = min(max(top_k * 6, 20), len(corpus))

        if query_vec is not None:
            if engine in ("chromadb", "hybrid") and self._chroma_collection is not None:
                count = self._chroma_collection.count()
                if count > 0:
                    res = self._chroma_collection.query(
                        query_embeddings=[query_vec.tolist()],
                        n_results=min(candidate_k, count),
                        include=["distances"],
                    )
                    ids = res.get("ids", [[]])[0]
                    dists = res.get("distances", [[]])[0]
                    for cid, dist in zip(ids, dists):
                        # Cosine distance in ChromaDB is (1 - cosine_similarity)
                        sim = max(0.0, min(1.0, 1.0 - float(dist)))
                        vec_sim_map[cid] = max(vec_sim_map.get(cid, 0.0), sim)
                        vec_engine_map[cid] = "chromadb"

            if (engine in ("faiss", "hybrid") or not vec_sim_map) and self._faiss_index is not None:
                if self._faiss_index.ntotal > 0 and self._faiss_records:
                    scores, indices = self._faiss_index.search(
                        np.asarray([query_vec], dtype="float32"),
                        min(candidate_k, self._faiss_index.ntotal),
                    )
                    for score, idx in zip(scores[0], indices[0]):
                        if 0 <= idx < len(self._faiss_records):
                            cid = self._faiss_records[idx]["chunk_id"]
                            # IndexFlatIP on L2-normalized vectors = cosine similarity
                            sim = max(0.0, min(1.0, float(score)))
                            if sim >= vec_sim_map.get(cid, 0.0):
                                vec_sim_map[cid] = sim
                                vec_engine_map.setdefault(cid, "faiss")

        # 3. BM25 keyword scores across full searchable text (title + topics + description + body)
        bm25_texts = [
            f"{rec['metadata']['title']} {' '.join(rec['metadata']['relevant_topics'])} "
            f"{' '.join(rec['metadata']['applicable_careers'])} {rec['metadata']['description']} "
            f"{rec['document']}"
            for rec in corpus
        ]
        bm25 = BM25Index(bm25_texts)
        raw_bm25_scores = bm25.score_all(raw_query)
        max_bm25 = max(raw_bm25_scores) if raw_bm25_scores else 0.0
        bm25_map: dict[str, float] = {
            rec["chunk_id"]: (s / max_bm25 if max_bm25 > 0 else 0.0)
            for rec, s in zip(corpus, raw_bm25_scores)
        }

        # 4. Reciprocal Rank Fusion over Dense Vector + BM25 rankings
        vec_ranked = [
            cid for cid, _ in sorted(vec_sim_map.items(), key=lambda kv: kv[1], reverse=True)
        ]
        bm25_ranked = [
            cid
            for cid, s in sorted(bm25_map.items(), key=lambda kv: kv[1], reverse=True)
            if s > 0
        ]
        rrf_scores = reciprocal_rank_fusion([vec_ranked, bm25_ranked], weights=[1.0, 1.4])

        # Build candidate pool ordered by RRF
        rec_by_id = {rec["chunk_id"]: rec for rec in corpus}
        pool_ids = [
            cid for cid, _ in sorted(rrf_scores.items(), key=lambda kv: kv[1], reverse=True)
        ][:candidate_k]

        # Apply metadata filters before reranking
        filtered_pool = [
            rec_by_id[cid]
            for cid in pool_ids
            if cid in rec_by_id and self._matches_filters(rec_by_id[cid]["metadata"], **filters)
        ]
        if not filtered_pool:
            return [], len(pool_ids)

        # 5. Optional Cross-Encoder Reranking
        ce_texts = [
            f"{r['metadata']['title']}. {r['metadata']['description']} {r['document']}"
            for r in filtered_pool
        ]
        ce_scores = self.reranker.rerank(contextual_query, ce_texts)

        # 6. Strict Relevance Validation Gate & Deduplication by title
        scored_items: list[dict[str, Any]] = []
        rejected_count = 0

        for idx, rec in enumerate(filtered_pool):
            meta = rec["metadata"]
            cid = rec["chunk_id"]
            doc_text = rec["document"]
            vec_sim = vec_sim_map.get(cid, 0.0)
            bm25_norm = bm25_map.get(cid, 0.0)
            ce_score = ce_scores[idx] if ce_scores is not None else None

            reg_score = evaluate_regional_match(
                f"{meta['geographical_applicability']} {doc_text}",
                meta["source_url"],
                country,
            )
            auth_score = float(meta.get("authority_score", 0.5))
            career_align = evaluate_career_alignment(
                career_goal=career_goal,
                applicable_careers=meta.get("applicable_careers"),
                domain=meta.get("domain", ""),
                title=meta["title"],
                text=doc_text,
                scope=scope,
            )

            verdict = validate_and_score_candidate(
                raw_query=raw_query,
                title=meta["title"],
                text=f"{meta['description']} {doc_text}",
                vector_sim=vec_sim,
                bm25_norm=bm25_norm,
                career_alignment=career_align,
                authority_score=auth_score,
                regional_score=reg_score,
                topics=meta.get("relevant_topics"),
                cross_encoder_score=ce_score,
                career_goal=career_goal if scope != "all_careers" else "",
                content_kind=meta.get("content_kind", "study_resource"),
            )

            if not verdict["accepted"]:
                rejected_count += 1
                continue

            desc = meta["description"] or doc_text[:220]
            if len(desc) > 260:
                desc = desc[:257].rstrip() + "..."

            scored_items.append(
                {
                    "title": meta["title"],
                    "description": desc,
                    "url": meta["source_url"],
                    "publisher": meta["publisher"],
                    "publication_date": meta["publication_date"],
                    "geographical_applicability": meta["geographical_applicability"],
                    "retrieval_date": meta["retrieval_date"],
                    "verified": meta["verified"],
                    "resource_type": meta["resource_type"],
                    "difficulty_level": meta["difficulty_level"],
                    "language": meta["language"],
                    "cost_tier": meta["cost_tier"],
                    "content_kind": meta["content_kind"],
                    "relevant_topics": meta["relevant_topics"],
                    "applicable_careers": meta["applicable_careers"],
                    "relevance_label": verdict["relevance_label"],
                    "why_relevant": verdict["why_relevant"],
                    "score": verdict["score"],
                    "snippet": desc,
                    "engine": vec_engine_map.get(cid, rec.get("engine", "hybrid")),
                }
            )

        scored_items.sort(key=lambda x: x["score"], reverse=True)
        seen_titles: set[str] = set()
        deduped: list[dict[str, Any]] = []
        for item in scored_items:
            key = item["title"].strip().lower()
            if key in seen_titles:
                continue
            seen_titles.add(key)
            deduped.append(item)
            if len(deduped) >= top_k:
                break

        return deduped, rejected_count

    def retrieve_study_resources(
        self,
        query: str,
        top_k: int = 5,
        engine: str = "hybrid",
        career_goal: str = "",
        country: str = "",
        subject: str = "",
        phase: str = "",
        proficiency: str = "",
        language: str = "",
        resource_type: str = "",
        difficulty_level: str = "",
        cost_tier: str = "",
        content_kind: str = "all",
        scope: str = "active_career",
        allow_web_search: bool = RAG_ENABLE_WEB_FALLBACK,
    ) -> dict[str, Any]:
        """
        Full context-aware Study Library search with hybrid retrieval,
        strict irrelevant-result rejection, and dynamic web fallback.
        """
        started = time.perf_counter()
        self._init_stores()
        self._purge_expired()

        clean_query = query.strip()
        if not clean_query:
            return {
                "results": [],
                "fallback_triggered": False,
                "provider_used": "none",
                "web_search_available": self.web_searcher.active_provider != "none",
                "rejected_count": 0,
                "message": "Enter a topic to search for study materials.",
                "latency_ms": 0,
            }

        # Check short-lived in-memory cache (5 min TTL)
        cache_key = hashlib.sha256(
            json.dumps(
                {
                    "q": clean_query.lower(),
                    "k": top_k,
                    "e": engine,
                    "cg": career_goal.lower(),
                    "c": country.lower(),
                    "s": subject.lower(),
                    "l": language.lower(),
                    "rt": resource_type.lower(),
                    "dl": difficulty_level.lower(),
                    "ct": cost_tier.lower(),
                    "ck": content_kind.lower(),
                    "sc": scope.lower(),
                    "aw": allow_web_search,
                },
                sort_keys=True,
            ).encode("utf-8")
        ).hexdigest()

        now_ts = time.monotonic()
        cached_entry = self._search_cache.get(cache_key)
        if cached_entry and (now_ts - cached_entry[0]) < 300:
            return cached_entry[1]

        contextual_query = build_contextual_query(
            query=clean_query,
            career_goal=career_goal,
            country=country,
            subject=subject,
            scope=scope,
        )
        filters = {
            "resource_type": resource_type,
            "difficulty_level": difficulty_level,
            "language": language if language and language.lower() != "all" else "",
            "cost_tier": cost_tier,
            "subject": subject,
            "content_kind": content_kind,
        }

        local_results, rejected_count = self._run_hybrid_local_pass(
            raw_query=clean_query,
            contextual_query=contextual_query,
            top_k=top_k,
            engine=engine,
            country=country,
            career_goal=career_goal,
            scope=scope,
            filters=filters,
        )

        fallback_triggered = False
        web_docs_added = 0
        provider_used = "library"

        if allow_web_search and len(local_results) < RAG_MIN_LOCAL_HITS:
            fallback_triggered = True
            search_queries = build_web_search_queries(
                query=clean_query,
                career_goal=career_goal,
                country=country,
                subject=subject,
                scope=scope,
            )
            web_cache_key = hashlib.sha256(
                f"multi::{search_queries[0].lower()}::{country.lower()}".encode("utf-8")
            ).hexdigest()
            expires_at = (
                datetime.now(timezone.utc) + timedelta(days=RAG_CACHE_TTL_DAYS)
            ).isoformat()

            cached_web = self.db.get_cached_web_search(web_cache_key)
            if cached_web is not None:
                provider_used = "cache"
                web_items = cached_web
            else:
                provider_used, web_items = self.web_searcher.search_multi(
                    queries=search_queries,
                    country=country,
                    max_results_per_query=3,
                    max_total=6,
                )
                if web_items:
                    self.db.save_cached_web_search(
                        query_hash=web_cache_key,
                        query_text=search_queries[0],
                        provider=provider_used,
                        results=web_items,
                        expires_at=expires_at,
                    )

            for item in web_items:
                try:
                    ing = self.ingest_document(
                        title=item["title"],
                        content=item["content"],
                        description=item.get("description", ""),
                        source_url=item.get("url", ""),
                        publisher=item.get("publisher", provider_used),
                        geographical_applicability=item.get(
                            "geographical_applicability", country or "Global"
                        ),
                        domain="dynamic_web",
                        verified=bool(item.get("verified", False)),
                        authority_score=float(item.get("authority_score", 0.6)),
                        expires_at=expires_at,
                        is_dynamic=True,
                        resource_type=item.get("resource_type", "Article"),
                        difficulty_level=item.get("difficulty_level", "Intermediate"),
                        language=item.get("language", "English"),
                        cost_tier=item.get("cost_tier", "Unverified"),
                        content_kind="study_resource",
                    )
                    if not ing.get("deduplicated"):
                        web_docs_added += 1
                except Exception as exc:
                    logger.warning("Failed to ingest web fallback resource: %s", exc)

            if web_docs_added > 0 or cached_web:
                local_results, rejected_count = self._run_hybrid_local_pass(
                    raw_query=clean_query,
                    contextual_query=contextual_query,
                    top_k=top_k,
                    engine=engine,
                    country=country,
                    career_goal=career_goal,
                    scope=scope,
                    filters=filters,
                )

        avg_sim = (
            sum(r["score"] for r in local_results) / len(local_results)
            if local_results
            else 0.0
        )
        verified_count = sum(1 for r in local_results if r.get("verified"))
        self.db.log_rag_retrieval(
            query_text=clean_query,
            engine=engine,
            local_hits=len(local_results),
            dynamic_triggered=fallback_triggered,
            avg_similarity=avg_sim,
            verified_hits=verified_count,
        )

        # Strip internal numeric score from public payload (expose calibrated relevance_label instead)
        public_results = []
        for item in local_results:
            copy_item = {k: v for k, v in item.items() if k != "score"}
            public_results.append(copy_item)

        web_available = self.web_searcher.active_provider != "none"
        if public_results:
            message = (
                f"Found {len(public_results)} relevant resource"
                f"{'s' if len(public_results) != 1 else ''}."
            )
            if fallback_triggered and web_docs_added > 0:
                message += " Additional educational sources were included."
        elif fallback_triggered and not web_available:
            message = "No suitable study materials were found in our library, and additional web search is currently unavailable."
        else:
            message = "No suitable study materials matched your search. Try broadening your keywords or searching across all careers."

        elapsed_ms = int((time.perf_counter() - started) * 1000)
        payload = {
            "results": public_results,
            "fallback_triggered": fallback_triggered,
            "web_docs_added": web_docs_added,
            "web_search_available": web_available,
            "provider_used": provider_used,
            "rejected_count": rejected_count,
            "query_context": {
                "career_goal": career_goal if scope != "all_careers" else "",
                "country": country,
                "scope": scope,
            },
            "message": message,
            "latency_ms": elapsed_ms,
        }
        self._search_cache[cache_key] = (now_ts, payload)
        return payload

    def retrieve(
        self,
        query: str,
        top_k: int = 4,
        engine: str = "hybrid",
        min_similarity: float = RAG_MIN_SIMILARITY,
        country: str = "",
        career_goal: str = "",
    ) -> list[SourceReference]:
        """Backward-compatible wrapper returning validated SourceReference objects."""
        self._init_stores()
        self._purge_expired()
        if not query.strip():
            return []

        contextual_query = build_contextual_query(
            query=query,
            career_goal=career_goal,
            country=country,
            scope="active_career" if career_goal else "all_careers",
        )
        items, _ = self._run_hybrid_local_pass(
            raw_query=query,
            contextual_query=contextual_query,
            top_k=top_k,
            engine=engine,
            country=country,
            career_goal=career_goal,
            scope="active_career" if career_goal else "all_careers",
            filters={},
        )
        return [
            SourceReference(
                title=item["title"],
                url=item["url"],
                publisher=item["publisher"],
                publication_date=item["publication_date"],
                geographical_applicability=item["geographical_applicability"],
                retrieval_date=item["retrieval_date"],
                verified=bool(item["verified"]),
                snippet=item["description"],
                engine=item["engine"],
            )
            for item in items
        ]

    def retrieve_hybrid(
        self,
        query: str,
        country: str = "",
        top_k: int = 5,
        engine: str = "hybrid",
        allow_web_search: bool = True,
        career_goal: str = "",
    ) -> tuple[list[SourceReference], dict[str, Any]]:
        """Backward-compatible hybrid RAG wrapper used by career roadmap & mentor agents."""
        result = self.retrieve_study_resources(
            query=query,
            top_k=top_k,
            engine=engine,
            career_goal=career_goal,
            country=country,
            scope="active_career" if career_goal else "all_careers",
            allow_web_search=allow_web_search,
        )
        refs = [
            SourceReference(
                title=item["title"],
                url=item["url"],
                publisher=item["publisher"],
                publication_date=item["publication_date"],
                geographical_applicability=item["geographical_applicability"],
                retrieval_date=item["retrieval_date"],
                verified=bool(item["verified"]),
                snippet=item["description"],
                engine=item["engine"],
            )
            for item in result["results"]
        ]
        meta = {
            "dynamic_triggered": result["fallback_triggered"],
            "provider_used": result["provider_used"],
            "web_docs_added": result["web_docs_added"],
            "verified_hits": sum(1 for r in refs if r.verified),
            "rejected_count": result["rejected_count"],
            "latency_ms": result["latency_ms"],
        }
        return refs, meta

    def status(self) -> dict[str, Any]:
        self._init_stores()
        self._purge_expired()
        chroma_count = (
            self._chroma_collection.count()
            if self._chroma_collection is not None
            else 0
        )
        faiss_count = int(self._faiss_index.ntotal) if self._faiss_index is not None else 0
        docs = self.db.list_knowledge_documents()
        return {
            "embedding": self.embedder.status,
            "search_provider": self.web_searcher.active_provider,
            "cache_ttl_days": RAG_CACHE_TTL_DAYS,
            "quality_metrics": self.db.get_rag_quality_metrics(),
            "chromadb": {
                "available": self._chroma_collection is not None,
                "chunks": chroma_count,
            },
            "faiss": {
                "available": self._faiss_index is not None,
                "vectors": faiss_count,
            },
            "documents_count": len(docs),
            "documents": docs,
        }
