from __future__ import annotations

import hashlib
import logging
import os
import re
from threading import Lock
from typing import Iterable

import numpy as np

from config import EMBEDDING_MODEL_NAME

logger = logging.getLogger(__name__)

_TOKEN_RE = re.compile(r"[a-z0-9]+")


def _lightweight_embed_texts(texts: list[str], dim: int = 384) -> np.ndarray:
    """Fast, zero-PyTorch 384-dim normalized n-gram hashing embedder for low-RAM hosts."""
    if not texts:
        return np.zeros((0, dim), dtype="float32")
    mat = np.zeros((len(texts), dim), dtype="float32")
    for row_idx, text in enumerate(texts):
        tokens = _TOKEN_RE.findall(text.lower())
        features = list(tokens)
        for i in range(len(tokens) - 1):
            features.append(f"{tokens[i]}_{tokens[i + 1]}")
        for tok in tokens:
            if len(tok) >= 4:
                for j in range(len(tok) - 2):
                    features.append(tok[j : j + 3])
        if not features:
            features = [text.lower() or "empty"]
        for feat in features:
            digest = hashlib.blake2b(feat.encode("utf-8"), digest_size=8).digest()
            val = int.from_bytes(digest, "little")
            idx = val % dim
            sign = 1.0 if (val >> 63) == 0 else -1.0
            mat[row_idx, idx] += sign
        norm = float(np.linalg.norm(mat[row_idx]))
        if norm > 0:
            mat[row_idx] /= norm
    return mat


class EmbeddingProvider:
    """Lazy-loaded Hugging Face sentence-transformers/all-MiniLM-L6-v2 embedding provider."""

    def __init__(self, model_name: str = EMBEDDING_MODEL_NAME) -> None:
        self.model_name = model_name
        self._model = None
        self._lock = Lock()
        self._load_error: str | None = None
        backend_pref = os.environ.get("RAG_EMBEDDING_BACKEND", "auto").strip().lower()
        is_render = os.environ.get("RENDER", "").strip().lower() == "true"
        self._use_lightweight = backend_pref == "lightweight" or (
            backend_pref == "auto" and is_render
        )

    def _ensure_model(self):
        if self._use_lightweight:
            return None
        if self._model is not None:
            return self._model
        with self._lock:
            if self._model is not None:
                return self._model
            try:
                from sentence_transformers import SentenceTransformer

                try:
                    self._model = SentenceTransformer(
                        self.model_name, local_files_only=True
                    )
                except Exception:
                    self._model = SentenceTransformer(self.model_name)
                self._load_error = None
            except Exception as exc:
                self._load_error = str(exc)
                logger.warning("Failed to load SentenceTransformer %s: %s", self.model_name, exc)
                raise RuntimeError(
                    f"Unable to load embedding model '{self.model_name}': {exc}"
                ) from exc
        return self._model

    @property
    def status(self) -> dict:
        return {
            "model": "lightweight-384" if self._use_lightweight else self.model_name,
            "loaded": True if self._use_lightweight else (self._model is not None),
            "error": self._load_error,
        }

    def embed_texts(self, texts: Iterable[str]) -> np.ndarray:
        items = [t for t in texts]
        if not items:
            return np.zeros((0, 384), dtype="float32")
        if self._use_lightweight:
            return _lightweight_embed_texts(items, dim=384)
        model = self._ensure_model()
        vectors = model.encode(
            items,
            normalize_embeddings=True,
            show_progress_bar=False,
        )
        return np.asarray(vectors, dtype="float32")

    def embed_query(self, query: str) -> np.ndarray:
        return self.embed_texts([query])[0]
