from __future__ import annotations

import logging
import math
import os
import re
from collections import Counter
from typing import Any

logger = logging.getLogger(__name__)

_WORD_RE = re.compile(r"[a-z0-9]+")

STOPWORDS = frozenset(
    {
        "a", "an", "and", "are", "as", "at", "be", "by", "for", "from", "has",
        "have", "how", "in", "into", "is", "it", "its", "of", "on", "or", "that",
        "the", "their", "this", "to", "use", "using", "was", "were", "what",
        "when", "where", "which", "who", "will", "with", "your", "you", "about",
        "basics", "basic", "applications", "application", "introduction", "intro",
        "overview", "guide", "guides", "study", "material", "materials", "learn",
        "learning", "course", "courses", "fundamentals", "fundamental", "core",
        "essentials", "essential", "complete", "beginner", "beginners", "advanced",
        "part", "level", "step", "steps", "resource", "resources", "notes", "pdf",
        "preparation", "prep", "exam", "exams", "path", "pathway", "career",
        "careers", "role", "roles", "job", "jobs", "field", "work", "best",
        "free", "online", "tutorial", "tutorials", "book", "books", "video",
        "videos", "paper", "papers", "practice", "skills", "skill", "become",
    }
)

# Very generic academic/meta terms that should NOT alone trigger a cross-domain match
GENERIC_DOMAIN_TERMS = frozenset(
    {
        "system", "systems", "management", "data", "science", "engineering",
        "analysis", "design", "planning", "development", "technology", "digital",
        "modern", "public", "national", "international", "global", "india",
        "indian", "united", "states", "policy", "law", "legal", "rules",
        "training", "education", "foundation", "foundations", "competencies",
        "requirements", "eligibility", "framework", "principles", "concepts",
        "methods", "method", "model", "models", "process", "project", "projects",
        "research", "standard", "standards", "official", "program", "service",
        "services", "professional", "degree", "exam", "examination", "theory",
    }
)


def tokenize(text: str, remove_stopwords: bool = True) -> list[str]:
    tokens = _WORD_RE.findall((text or "").lower())
    if not remove_stopwords:
        return tokens
    return [t for t in tokens if len(t) >= 2 and t not in STOPWORDS]


def extract_distinctive_terms(text: str) -> list[str]:
    """Return ordered unique terms that carry real topical meaning (non-stopword, non-generic)."""
    seen: set[str] = set()
    out: list[str] = []
    for tok in tokenize(text, remove_stopwords=True):
        if tok in GENERIC_DOMAIN_TERMS or len(tok) < 2:
            continue
        if tok not in seen:
            seen.add(tok)
            out.append(tok)
    return out


def extract_topic_terms(text: str) -> list[str]:
    """Return all meaningful topic tokens (includes domain words, excludes pure stopwords)."""
    seen: set[str] = set()
    out: list[str] = []
    for tok in tokenize(text, remove_stopwords=True):
        if tok not in seen:
            seen.add(tok)
            out.append(tok)
    return out


def should_apply_career_context(query: str, career_goal: str, scope: str = "active_career") -> bool:
    """Decide whether to enrich search with active career context."""
    if not career_goal or not career_goal.strip():
        return False
    if scope.strip().lower() == "all_careers":
        return False
    # If the user's query already mentions the career goal directly, still apply context
    return True


def build_contextual_query(
    query: str,
    career_goal: str = "",
    country: str = "",
    subject: str = "",
    scope: str = "active_career",
) -> str:
    """Construct a clean, context-aware retrieval query without duplicating terms."""
    parts: list[str] = [query.strip()]
    q_low = query.lower()
    if should_apply_career_context(query, career_goal, scope):
        if career_goal.strip().lower() not in q_low:
            parts.append(career_goal.strip())
    if subject and subject.strip().lower() not in q_low:
        parts.append(subject.strip())
    if country and country.strip().lower() not in {"global", ""} and country.strip().lower() not in q_low:
        parts.append(country.strip())
    return " ".join(p for p in parts if p)


def build_web_search_queries(
    query: str,
    career_goal: str = "",
    country: str = "",
    subject: str = "",
    scope: str = "active_career",
) -> list[str]:
    """Generate 2-3 focused, authoritative educational web search queries."""
    base = query.strip()
    if not base:
        return []
    use_career = should_apply_career_context(base, career_goal, scope)
    queries: list[str] = []

    if use_career:
        ctx_parts = [base, career_goal.strip()]
        if country and country.strip().lower() != "global":
            ctx_parts.append(country.strip())
        queries.append(" ".join(ctx_parts) + " study material official guide")
        if subject and subject.strip().lower() not in base.lower():
            queries.append(f"{subject.strip()} {base} {career_goal.strip()} lecture notes course")
        else:
            queries.append(f"{base} governance applications textbook pdf official documentation")
    else:
        queries.append(f"{base} study material official documentation course")
        if country and country.strip().lower() != "global":
            queries.append(f"{base} {country.strip()} educational resources")

    # Deduplicate while preserving order
    unique: list[str] = []
    seen: set[str] = set()
    for q in queries:
        norm = q.lower().strip()
        if norm not in seen:
            seen.add(norm)
            unique.append(q)
    return unique[:3]


class BM25Index:
    """Lightweight pure-Python BM25Okapi scorer for hybrid keyword retrieval."""

    def __init__(self, documents: list[str], k1: float = 1.5, b: float = 0.75) -> None:
        self.k1 = k1
        self.b = b
        self.corpus_size = len(documents)
        self.doc_freqs: list[Counter[str]] = []
        self.doc_lens: list[int] = []
        df: Counter[str] = Counter()

        for text in documents:
            toks = tokenize(text, remove_stopwords=True)
            counts = Counter(toks)
            self.doc_freqs.append(counts)
            self.doc_lens.append(len(toks))
            for tok in counts:
                df[tok] += 1

        self.avgdl = (sum(self.doc_lens) / self.corpus_size) if self.corpus_size > 0 else 1.0
        self.idf: dict[str, float] = {}
        for term, freq in df.items():
            # Standard BM25 IDF with smoothing so small corpora stay non-negative
            self.idf[term] = math.log(1.0 + (self.corpus_size - freq + 0.5) / (freq + 0.5))

    def score_all(self, query: str) -> list[float]:
        if self.corpus_size == 0:
            return []
        q_terms = tokenize(query, remove_stopwords=True)
        if not q_terms:
            return [0.0] * self.corpus_size

        scores: list[float] = []
        for idx in range(self.corpus_size):
            freqs = self.doc_freqs[idx]
            dl = self.doc_lens[idx]
            s = 0.0
            for term in q_terms:
                tf = freqs.get(term, 0)
                if tf == 0:
                    continue
                idf = self.idf.get(term, 0.0)
                denom = tf + self.k1 * (1.0 - self.b + self.b * (dl / max(self.avgdl, 1.0)))
                s += idf * (tf * (self.k1 + 1.0)) / max(denom, 1e-6)
            scores.append(s)
        return scores


def reciprocal_rank_fusion(
    ranked_lists: list[list[str]],
    weights: list[float] | None = None,
    k: int = 60,
) -> dict[str, float]:
    """Fuse multiple ranked ID lists using weighted Reciprocal Rank Fusion."""
    scores: dict[str, float] = {}
    if weights is None:
        weights = [1.0] * len(ranked_lists)
    for rlist, w in zip(ranked_lists, weights):
        for rank, item_id in enumerate(rlist, start=1):
            scores[item_id] = scores.get(item_id, 0.0) + w * (1.0 / (k + rank))
    return scores


class OptionalCrossEncoderReranker:
    """
    Uses cross-encoder/ms-marco-MiniLM-L-6-v2 only when explicitly enabled
    and not on Render 512MB tier, keeping memory safe by default.
    """

    def __init__(self, model_name: str = "cross-encoder/ms-marco-MiniLM-L-6-v2") -> None:
        self.model_name = model_name
        self._model = None
        pref = os.environ.get("RAG_ENABLE_CROSS_ENCODER", "auto").strip().lower()
        is_render = os.environ.get("RENDER", "").strip().lower() == "true"
        self._enabled = pref == "true" and not is_render

    def rerank(self, query: str, texts: list[str]) -> list[float] | None:
        if not self._enabled or not texts:
            return None
        try:
            if self._model is None:
                from sentence_transformers import CrossEncoder

                self._model = CrossEncoder(self.model_name)
            pairs = [(query, t[:1000]) for t in texts]
            raw_scores = self._model.predict(pairs)
            # Sigmoid normalize logits to [0, 1]
            return [1.0 / (1.0 + math.exp(-max(-10.0, min(10.0, float(s))))) for s in raw_scores]
        except Exception as exc:
            logger.warning("CrossEncoder reranker unavailable, using hybrid fallback: %s", exc)
            self._enabled = False
            return None


def compute_topic_coverage(query: str, title: str, text: str, topics: list[str] | None = None) -> dict[str, Any]:
    """Measure genuine topical match between the user's query and a candidate document."""
    doc_title_tokens = set(tokenize(title, remove_stopwords=True))
    doc_topics_tokens = set(tokenize(" ".join(topics or []), remove_stopwords=True))
    doc_body_tokens = set(tokenize(text, remove_stopwords=True))
    all_doc_tokens = doc_title_tokens | doc_topics_tokens | doc_body_tokens

    distinctive = extract_distinctive_terms(query)
    topic_terms = extract_topic_terms(query)

    # Check exact token match or clean prefix stem match (e.g. "geospatial" ~ "geospatial", "admin" ~ "administration")
    def _matches(term: str, vocab: set[str]) -> bool:
        if term in vocab:
            return True
        if len(term) >= 5:
            stem = term[:5]
            return any(v.startswith(stem) for v in vocab if len(v) >= 5)
        return False

    matched_distinctive = [t for t in distinctive if _matches(t, all_doc_tokens)]
    matched_title = [t for t in distinctive if _matches(t, doc_title_tokens | doc_topics_tokens)]
    matched_all = [t for t in topic_terms if _matches(t, all_doc_tokens)]

    distinctive_ratio = (len(matched_distinctive) / len(distinctive)) if distinctive else 0.0
    title_ratio = (len(matched_title) / len(distinctive)) if distinctive else 0.0
    all_ratio = (len(matched_all) / len(topic_terms)) if topic_terms else 0.0

    # Phrase boost for multi-word exact matches
    q_clean = re.sub(r"\s+", " ", query.lower()).strip()
    doc_low = f"{title} {' '.join(topics or [])} {text}".lower()
    phrase_hit = len(q_clean) >= 6 and q_clean in doc_low

    return {
        "distinctive_terms": distinctive,
        "matched_distinctive": matched_distinctive,
        "matched_title": matched_title,
        "distinctive_ratio": distinctive_ratio,
        "title_ratio": title_ratio,
        "all_ratio": all_ratio,
        "phrase_hit": phrase_hit,
    }


def evaluate_career_alignment(
    career_goal: str,
    applicable_careers: list[str] | None,
    domain: str,
    title: str,
    text: str,
    scope: str = "active_career",
) -> float:
    """Return career alignment score in [0.0, 1.0]. Neutral (0.65) when no career context."""
    if not career_goal or scope == "all_careers":
        return 0.65
    goal_l = career_goal.lower().strip()
    goal_tokens = set(extract_topic_terms(goal_l))
    careers_text = " ".join(applicable_careers or []).lower()

    if "all" in careers_text or "any" in careers_text:
        return 0.72
    if goal_l in careers_text or (careers_text and careers_text in goal_l):
        return 1.0

    # Partial token match against career metadata, domain, title, and body
    meta_tokens = set(extract_topic_terms(f"{careers_text} {domain.replace('_', ' ')} {title}"))
    body_tokens = set(extract_topic_terms(text[:1200]))

    if goal_tokens:
        meta_overlap = len(goal_tokens & meta_tokens) / len(goal_tokens)
        body_overlap = len(goal_tokens & body_tokens) / len(goal_tokens)
        if meta_overlap >= 0.5:
            return 0.92
        if meta_overlap > 0 or body_overlap >= 0.5:
            return 0.75

    # Clearly labeled unrelated specific career document (e.g., medical licensing for an IAS query)
    if applicable_careers and len(applicable_careers) > 0:
        return 0.25
    return 0.5


def validate_and_score_candidate(
    raw_query: str,
    title: str,
    text: str,
    vector_sim: float,
    bm25_norm: float,
    career_alignment: float,
    authority_score: float,
    regional_score: float,
    topics: list[str] | None = None,
    cross_encoder_score: float | None = None,
    career_goal: str = "",
    content_kind: str = "study_resource",
) -> dict[str, Any]:
    """
    Calibrated relevance validator & scorer.
    Rejects unrelated documents (e.g. Medicine/CS/ML for an IAS GIS query)
    while preserving legitimately relevant interdisciplinary resources.
    """
    cov = compute_topic_coverage(raw_query, title, text, topics)
    d_ratio = cov["distinctive_ratio"]
    t_ratio = cov["title_ratio"]
    all_ratio = cov["all_ratio"]
    has_distinctive = len(cov["distinctive_terms"]) > 0

    # Strict rejection gate:
    # A document MUST have real topical evidence matching the query.
    rejected_reason = ""
    if has_distinctive and not cov["phrase_hit"]:
        if len(cov["matched_distinctive"]) == 0:
            # Zero distinctive query terms matched anywhere in title, topics, or content.
            # Reject unless a strong cross-encoder explicitly confirms semantic equivalence.
            if cross_encoder_score is None or cross_encoder_score < 0.72:
                rejected_reason = "no_topic_match"
        elif d_ratio < 0.25 and t_ratio == 0.0 and vector_sim < 0.55 and bm25_norm < 0.35:
            rejected_reason = "weak_topic_match"
    elif not has_distinctive and all_ratio < 0.25 and vector_sim < 0.45:
        rejected_reason = "low_semantic_match"

    # Reject completely wrong-career licensing requirement docs if topical match isn't strong
    if (
        not rejected_reason
        and content_kind == "career_requirement"
        and career_goal
        and career_alignment < 0.4
        and d_ratio < 0.6
    ):
        rejected_reason = "wrong_career_requirement"

    # Composite calibrated score in [0, 1]
    if cross_encoder_score is not None:
        base_score = (
            cross_encoder_score * 0.40
            + vector_sim * 0.15
            + bm25_norm * 0.15
            + d_ratio * 0.15
            + career_alignment * 0.08
            + regional_score * 0.04
            + authority_score * 0.03
        )
    else:
        base_score = (
            d_ratio * 0.30
            + t_ratio * 0.15
            + bm25_norm * 0.20
            + max(0.0, min(1.0, vector_sim)) * 0.15
            + career_alignment * 0.10
            + regional_score * 0.05
            + authority_score * 0.05
        )
    if cov["phrase_hit"]:
        base_score = min(1.0, base_score + 0.12)

    final_score = round(max(0.0, min(1.0, base_score)), 4)

    if not rejected_reason and final_score < 0.28:
        rejected_reason = "below_relevance_threshold"

    if final_score >= 0.62:
        label = "Highly relevant"
    elif final_score >= 0.42:
        label = "Relevant"
    else:
        label = "Related"

    # Build human-friendly explanation of why this resource matched
    reasons: list[str] = []
    if cov["matched_title"]:
        reasons.append(f"Directly covers {', '.join(cov['matched_title'][:3])}")
    elif cov["matched_distinctive"]:
        reasons.append(f"Matches topic terms: {', '.join(cov['matched_distinctive'][:3])}")
    if career_goal and career_alignment >= 0.85:
        reasons.append(f"aligned with {career_goal}")
    if regional_score >= 0.95:
        reasons.append("regionally applicable")
    if authority_score >= 0.88:
        reasons.append("authoritative source")

    why_relevant = "; ".join(reasons)
    if why_relevant:
        why_relevant = why_relevant[0].upper() + why_relevant[1:] + "."
    else:
        why_relevant = "Matches your search topic and learning goals."

    return {
        "accepted": rejected_reason == "",
        "rejected_reason": rejected_reason,
        "score": final_score,
        "relevance_label": label,
        "why_relevant": why_relevant,
        "coverage": cov,
    }
