from __future__ import annotations

import logging
from threading import Lock
from typing import Iterable

import numpy as np

from config import EMBEDDING_MODEL_NAME

logger = logging.getLogger(__name__)


class EmbeddingProvider:
    """Lazy-loaded Hugging Face sentence-transformers/all-MiniLM-L6-v2 embedding provider."""

    def __init__(self, model_name: str = EMBEDDING_MODEL_NAME) -> None:
        self.model_name = model_name
        self._model = None
        self._lock = Lock()
        self._load_error: str | None = None

    def _ensure_model(self):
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
            "model": self.model_name,
            "loaded": self._model is not None,
            "error": self._load_error,
        }

    def embed_texts(self, texts: Iterable[str]) -> np.ndarray:
        items = [t for t in texts]
        if not items:
            return np.zeros((0, 384), dtype="float32")
        model = self._ensure_model()
        vectors = model.encode(
            items,
            normalize_embeddings=True,
            show_progress_bar=False,
        )
        return np.asarray(vectors, dtype="float32")

    def embed_query(self, query: str) -> np.ndarray:
        return self.embed_texts([query])[0]
