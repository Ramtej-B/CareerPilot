from __future__ import annotations

import hashlib
import json
import logging
import os
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Any

import numpy as np

from config import (
    CHROMA_PERSIST_DIR,
    FAISS_INDEX_DIR,
    RAG_CACHE_TTL_DAYS,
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
from schemas.career import SourceReference

logger = logging.getLogger(__name__)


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
    Retrieval-Augmented Generation pipeline powered by:
    - Hugging Face sentence-transformers/all-MiniLM-L6-v2
    - ChromaDB persistent vector store
    - FAISS similarity search index (alternative retrieval engine)
    - SQLite3 document registry for citation provenance
    """

    def __init__(
        self,
        db: CareerDatabase,
        embedder: EmbeddingProvider | None = None,
        chroma_dir: Path = CHROMA_PERSIST_DIR,
        faiss_dir: Path = FAISS_INDEX_DIR,
        web_searcher: DynamicWebSearcher | None = None,
    ) -> None:
        self.db = db
        self.embedder = embedder or EmbeddingProvider()
        self.web_searcher = web_searcher or DynamicWebSearcher()
        self.chroma_dir = Path(chroma_dir)
        self.faiss_dir = Path(faiss_dir)
        self.chroma_dir.mkdir(parents=True, exist_ok=True)
        self.faiss_dir.mkdir(parents=True, exist_ok=True)

        self._chroma_collection = None
        self._faiss_index = None
        self._faiss_records: list[dict[str, Any]] = []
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

        # 2. Initialize FAISS index from disk if available
        faiss_index_file = self.faiss_dir / "careerpilot.index"
        faiss_meta_file = self.faiss_dir / "metadata.json"
        try:
            import faiss

            if faiss_index_file.exists() and faiss_meta_file.exists():
                self._faiss_index = faiss.read_index(str(faiss_index_file))
                self._faiss_records = json.loads(
                    faiss_meta_file.read_text(encoding="utf-8")
                )
            else:
                self._faiss_index = faiss.IndexFlatIP(384)
                self._faiss_records = []
        except Exception as exc:
            logger.warning("FAISS unavailable: %s", exc)
            self._faiss_index = None
            self._faiss_records = []

        self._initialized = True

        # Seed knowledge base on first run if empty
        existing_docs = self.db.list_knowledge_documents()
        if not existing_docs:
            self.seed_defaults()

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
        count = 0
        today = date.today().isoformat()
        for doc in SEED_KNOWLEDGE_DOCUMENTS:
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
                )
                count += 1
            except Exception as exc:
                logger.warning("Skipping seed document %s: %s", doc["id"], exc)
        return count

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

        # Duplicate detection by URL or content hash (unless explicit doc_id upsert)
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

        chunks = chunk_text(cleaned_content)
        embeddings = self.embedder.embed_texts(chunks)

        chunk_ids = [f"{resolved_id}__chunk_{i}" for i in range(len(chunks))]
        metadatas = [
            {
                "doc_id": resolved_id,
                "title": title,
                "source_url": source_url,
                "publisher": publisher,
                "publication_date": publication_date or resolved_date,
                "geographical_applicability": geographical_applicability or "Global",
                "retrieval_date": resolved_date,
                "domain": domain,
                "verified": bool(verified),
                "authority_score": float(authority_score),
            }
            for _ in chunks
        ]

        # Store in ChromaDB
        if self._chroma_collection is not None:
            self._chroma_collection.upsert(
                ids=chunk_ids,
                embeddings=embeddings.tolist(),
                documents=chunks,
                metadatas=metadatas,
            )

        # Store in FAISS (avoid duplicates by filtering previous chunks of same doc_id)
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

    def retrieve(
        self,
        query: str,
        top_k: int = 4,
        engine: str = "chromadb",
        min_similarity: float = RAG_MIN_SIMILARITY,
        country: str = "",
    ) -> list[SourceReference]:
        self._init_stores()
        self._purge_expired()
        if not query.strip():
            return []

        try:
            query_vec = self.embedder.embed_query(query)
        except Exception as exc:
            logger.warning("RAG query embedding failed: %s", exc)
            return []

        results: list[tuple[float, float, dict[str, Any], str, str]] = []

        if engine in ("chromadb", "hybrid") and self._chroma_collection is not None:
            count = self._chroma_collection.count()
            if count > 0:
                res = self._chroma_collection.query(
                    query_embeddings=[query_vec.tolist()],
                    n_results=min(max(top_k * 2, top_k), count),
                    include=["documents", "metadatas", "distances"],
                )
                docs = res.get("documents", [[]])[0]
                metas = res.get("metadatas", [[]])[0]
                dists = res.get("distances", [[]])[0]
                for doc, meta, dist in zip(docs, metas, dists):
                    sim = max(0.0, 1.0 - float(dist))
                    if sim >= min_similarity:
                        reg = evaluate_regional_match(
                            f"{meta.get('geographical_applicability', '')} {doc}",
                            str(meta.get("source_url", "")),
                            country,
                        )
                        auth = float(meta.get("authority_score", 0.7 if meta.get("verified") else 0.5))
                        rank_score = (sim * 0.7) + (auth * 0.15) + (reg * 0.15)
                        results.append((rank_score, sim, meta, doc, "chromadb"))

        if (engine in ("faiss", "hybrid") or self._chroma_collection is None) and self._faiss_index is not None:
            if self._faiss_index.ntotal > 0 and self._faiss_records:
                k = min(max(top_k * 2, top_k), self._faiss_index.ntotal)
                scores, indices = self._faiss_index.search(
                    np.asarray([query_vec], dtype="float32"), k
                )
                for score, idx in zip(scores[0], indices[0]):
                    if 0 <= idx < len(self._faiss_records):
                        sim = float(score)
                        if sim >= min_similarity:
                            rec = self._faiss_records[idx]
                            meta = rec["metadata"]
                            doc = rec["document"]
                            reg = evaluate_regional_match(
                                f"{meta.get('geographical_applicability', '')} {doc}",
                                str(meta.get("source_url", "")),
                                country,
                            )
                            auth = float(meta.get("authority_score", 0.7 if meta.get("verified") else 0.5))
                            rank_score = (sim * 0.7) + (auth * 0.15) + (reg * 0.15)
                            results.append((rank_score, sim, meta, doc, "faiss"))

        # Deduplicate by title keeping highest rank_score
        results.sort(key=lambda item: item[0], reverse=True)
        seen_titles: set[str] = set()
        refs: list[SourceReference] = []
        for _rank, sim, meta, snippet, used_engine in results:
            title = str(meta.get("title", "Knowledge Reference"))
            if title in seen_titles:
                continue
            seen_titles.add(title)
            refs.append(
                SourceReference(
                    title=title,
                    url=str(meta.get("source_url", "")),
                    publisher=str(meta.get("publisher", "")),
                    publication_date=str(meta.get("publication_date", "")),
                    geographical_applicability=str(
                        meta.get("geographical_applicability", "Global")
                    ),
                    retrieval_date=str(
                        meta.get("retrieval_date", date.today().isoformat())
                    ),
                    verified=bool(meta.get("verified", False)),
                    snippet=f"[Relevance {round(sim * 100)}%] {snippet}",
                    engine=used_engine,
                )
            )
            if len(refs) >= top_k:
                break

        return refs

    def retrieve_hybrid(
        self,
        query: str,
        country: str = "",
        top_k: int = 5,
        engine: str = "chromadb",
        allow_web_search: bool = True,
    ) -> tuple[list[SourceReference], dict[str, Any]]:
        """
        Hybrid Dynamic RAG:
        1. Query local ChromaDB / FAISS.
        2. Evaluate relevance and verified regional coverage.
        3. If insufficient, check SQLite search cache or run dynamic web search,
           sanitize untrusted content, chunk, embed, store in ChromaDB + FAISS, and re-retrieve.
        """
        local_refs = self.retrieve(query=query, top_k=top_k, engine=engine, country=country)
        verified_local = [r for r in local_refs if r.verified]
        dynamic_triggered = False
        web_docs_added = 0
        provider_used = "local"

        needs_expansion = (
            allow_web_search
            and (len(local_refs) < RAG_MIN_LOCAL_HITS or len(verified_local) == 0)
        )

        if needs_expansion:
            dynamic_triggered = True
            cache_key = hashlib.sha256(
                f"{query.lower().strip()}::{country.lower().strip()}".encode("utf-8")
            ).hexdigest()
            cached = self.db.get_cached_web_search(cache_key)
            expires_at = (
                datetime.now(timezone.utc) + timedelta(days=RAG_CACHE_TTL_DAYS)
            ).isoformat()

            if cached is not None:
                provider_used = "cache"
                web_results = cached
            else:
                provider_used, web_results = self.web_searcher.search(
                    query=query, country=country, max_results=4
                )
                if web_results:
                    self.db.save_cached_web_search(
                        query_hash=cache_key,
                        query_text=query,
                        provider=provider_used,
                        results=web_results,
                        expires_at=expires_at,
                    )

            for item in web_results:
                try:
                    res = self.ingest_document(
                        title=item["title"],
                        content=item["content"],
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
                    )
                    if not res.get("deduplicated"):
                        web_docs_added += 1
                except Exception as exc:
                    logger.warning("Failed to ingest dynamic web result: %s", exc)

            if web_docs_added > 0 or cached:
                local_refs = self.retrieve(
                    query=query, top_k=top_k, engine=engine, country=country
                )

        sim_values = []
        for r in local_refs:
            if r.snippet.startswith("[Relevance "):
                try:
                    pct = float(r.snippet.split("%]")[0].replace("[Relevance ", ""))
                    sim_values.append(pct / 100.0)
                except ValueError:
                    pass
        avg_sim = sum(sim_values) / len(sim_values) if sim_values else 0.0
        verified_count = sum(1 for r in local_refs if r.verified)

        self.db.log_rag_retrieval(
            query_text=query,
            engine=engine,
            local_hits=len(local_refs),
            dynamic_triggered=dynamic_triggered,
            avg_similarity=avg_sim,
            verified_hits=verified_count,
        )

        meta = {
            "dynamic_triggered": dynamic_triggered,
            "provider_used": provider_used,
            "web_docs_added": web_docs_added,
            "verified_hits": verified_count,
            "avg_similarity": round(avg_sim, 3),
        }
        return local_refs, meta

    def status(self) -> dict[str, Any]:
        self._init_stores()
        self._purge_expired()
        chroma_count = (
            self._chroma_collection.count()
            if self._chroma_collection is not None
            else 0
        )
        faiss_count = (
            int(self._faiss_index.ntotal)
            if self._faiss_index is not None
            else 0
        )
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
