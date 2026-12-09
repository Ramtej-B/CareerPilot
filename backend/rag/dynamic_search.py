from __future__ import annotations

import html
import ipaddress
import logging
import re
from typing import Any
from urllib.parse import urlparse

import requests

from config import RAG_SEARCH_PROVIDER, TAVILY_API_KEY

logger = logging.getLogger(__name__)

AUTHORITATIVE_TLDS = (".gov", ".edu", ".gov.in", ".gov.uk", ".gov.au", ".ac.uk", ".edu.in", ".org")
AUTHORITATIVE_DOMAINS = (
    "python.org",
    "docs.python.org",
    "pytorch.org",
    "tensorflow.org",
    "scikit-learn.org",
    "quantum.ibm.com",
    "qiskit.org",
    "ieee.org",
    "acm.org",
    "faa.gov",
    "dgca.gov.in",
    "easa.europa.eu",
    "icai.org",
    "bls.gov",
    "onetonline.org",
    "coursera.org",
    "edx.org",
    "mit.edu",
    "stanford.edu",
    "wikipedia.org",
)

INJECTION_PATTERNS = [
    re.compile(r"(?i)ignore\s+(all\s+)?(previous|prior|above)\s+instructions?"),
    re.compile(r"(?i)disregard\s+(all\s+)?(previous|prior)\s+instructions?"),
    re.compile(r"(?i)you\s+are\s+now\s+(a|an|the)\b"),
    re.compile(r"(?i)^\s*(system|assistant|developer)\s*:\s*", re.MULTILINE),
    re.compile(r"<\|.*?\|>"),
]


def validate_source_url(url: str) -> bool:
    """Validate that a retrieved URL is a safe public http(s) URL."""
    if not url or not isinstance(url, str):
        return False
    try:
        parsed = urlparse(url.strip())
    except Exception:
        return False
    if parsed.scheme not in {"http", "https"} or not parsed.netloc:
        return False
    host = (parsed.hostname or "").lower()
    if not host or host in {"localhost", "127.0.0.1", "0.0.0.0"}:
        return False
    try:
        ip = ipaddress.ip_address(host)
        if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved:
            return False
    except ValueError:
        pass
    return "." in host


def sanitize_untrusted_text(raw_text: str, max_chars: int = 3500) -> str:
    """Strip HTML and neutralize prompt-injection patterns from retrieved web text."""
    if not raw_text:
        return ""
    text = re.sub(r"<script[\s\S]*?</script>", " ", raw_text, flags=re.I)
    text = re.sub(r"<style[\s\S]*?</style>", " ", text, flags=re.I)
    text = re.sub(r"<[^>]+>", " ", text)
    text = html.unescape(text)
    for pattern in INJECTION_PATTERNS:
        text = pattern.sub("[redacted-instruction]", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text[:max_chars]


def evaluate_source_authority(url: str, publisher: str = "") -> tuple[float, bool]:
    """
    Score source authority in [0.0, 1.0] and determine whether it qualifies as verified.
    Official government, academic, licensing, and standards bodies receive highest scores.
    """
    if not validate_source_url(url):
        return 0.25, False
    host = (urlparse(url).hostname or "").lower()
    pub_lower = (publisher or "").lower()

    if any(host.endswith(tld) for tld in (".gov", ".gov.in", ".gov.uk", ".gov.au")):
        return 0.96, True
    if any(host.endswith(tld) for tld in (".edu", ".ac.uk", ".edu.in")):
        return 0.92, True
    if any(host == dom or host.endswith(f".{dom}") for dom in AUTHORITATIVE_DOMAINS):
        if "wikipedia.org" in host:
            return 0.72, True
        return 0.88, True
    if host.endswith(".org") or any(
        kw in pub_lower for kw in ("official", "council", "board", "institute", "authority", "university")
    ):
        return 0.78, True
    return 0.55, False


def evaluate_regional_match(text: str, url: str, target_country: str) -> float:
    """Return regional relevance boost/score in [0.0, 1.0]."""
    if not target_country or target_country.strip().lower() in {"", "global"}:
        return 0.8
    country_l = target_country.strip().lower()
    combined = f"{text} {url}".lower()
    if country_l in combined:
        return 1.0
    if country_l == "india" and (".in" in url.lower() or "dgca" in combined or "icai" in combined):
        return 1.0
    if country_l in {"us", "usa", "united states"} and (".gov" in url.lower() or "faa" in combined or "bls" in combined):
        return 0.95
    return 0.5


class DynamicWebSearcher:
    """Configurable web search client (Tavily primary, Wikipedia public API fallback)."""

    def __init__(
        self,
        tavily_api_key: str = TAVILY_API_KEY,
        provider: str = RAG_SEARCH_PROVIDER,
        timeout_seconds: int = 8,
    ) -> None:
        self.tavily_api_key = tavily_api_key.strip()
        self.provider = (provider or "auto").strip().lower()
        self.timeout_seconds = timeout_seconds

    @property
    def active_provider(self) -> str:
        if self.provider == "none":
            return "none"
        if self.provider == "tavily" or (self.provider == "auto" and self.tavily_api_key):
            return "tavily" if self.tavily_api_key else "wikipedia"
        return "wikipedia"

    def search(
        self,
        query: str,
        country: str = "",
        max_results: int = 4,
    ) -> tuple[str, list[dict[str, Any]]]:
        """Search external sources and return (provider_used, normalized_results)."""
        provider = self.active_provider
        if provider == "none" or not query.strip():
            return "none", []

        if provider == "tavily":
            try:
                results = self._search_tavily(query, country, max_results)
                if results:
                    return "tavily", results
            except Exception as exc:
                logger.warning("Tavily search failed, falling back to Wikipedia: %s", exc)

        try:
            results = self._search_wikipedia(query, country, max_results)
            return "wikipedia", results
        except Exception as exc:
            logger.warning("Dynamic web search unavailable (%s): %s", provider, exc)
            return provider, []

    def _search_tavily(
        self, query: str, country: str, max_results: int
    ) -> list[dict[str, Any]]:
        scoped_query = f"{query} {country} official curriculum licensing requirements".strip()
        resp = requests.post(
            "https://api.tavily.com/search",
            json={
                "api_key": self.tavily_api_key,
                "query": scoped_query,
                "search_depth": "advanced",
                "include_raw_content": False,
                "max_results": max_results,
            },
            timeout=self.timeout_seconds,
        )
        resp.raise_for_status()
        data = resp.json()
        normalized: list[dict[str, Any]] = []
        for item in data.get("results", []):
            url = str(item.get("url", "")).strip()
            if not validate_source_url(url):
                continue
            title = sanitize_untrusted_text(str(item.get("title", "")), max_chars=180)
            content = sanitize_untrusted_text(str(item.get("content", "")), max_chars=2500)
            if not content:
                continue
            host = urlparse(url).hostname or "Web Source"
            authority, verified = evaluate_source_authority(url, host)
            normalized.append(
                {
                    "title": title or host,
                    "url": url,
                    "publisher": host,
                    "content": content,
                    "authority_score": authority,
                    "verified": verified,
                    "geographical_applicability": country or "Global",
                }
            )
        return normalized

    def _search_wikipedia(
        self, query: str, country: str, max_results: int
    ) -> list[dict[str, Any]]:
        search_term = f"{query} {country}".strip()
        resp = requests.get(
            "https://en.wikipedia.org/w/api.php",
            params={
                "action": "query",
                "list": "search",
                "srsearch": search_term,
                "srlimit": max_results,
                "format": "json",
            },
            headers={"User-Agent": "CareerPilot-RAG/2.0"},
            timeout=self.timeout_seconds,
        )
        resp.raise_for_status()
        hits = resp.json().get("query", {}).get("search", [])
        normalized: list[dict[str, Any]] = []
        for hit in hits[:max_results]:
            page_title = str(hit.get("title", "")).strip()
            if not page_title:
                continue
            extract_resp = requests.get(
                "https://en.wikipedia.org/w/api.php",
                params={
                    "action": "query",
                    "prop": "extracts",
                    "exintro": True,
                    "explaintext": True,
                    "titles": page_title,
                    "format": "json",
                },
                headers={"User-Agent": "CareerPilot-RAG/2.0"},
                timeout=self.timeout_seconds,
            )
            extract_resp.raise_for_status()
            pages = extract_resp.json().get("query", {}).get("pages", {})
            extract_text = ""
            for p in pages.values():
                extract_text = str(p.get("extract", ""))
                break
            cleaned = sanitize_untrusted_text(extract_text or str(hit.get("snippet", "")), max_chars=2500)
            if len(cleaned) < 40:
                continue
            url = f"https://en.wikipedia.org/wiki/{page_title.replace(' ', '_')}"
            authority, verified = evaluate_source_authority(url, "Wikipedia")
            normalized.append(
                {
                    "title": page_title,
                    "url": url,
                    "publisher": "Wikipedia (Public Reference)",
                    "content": cleaned,
                    "authority_score": authority,
                    "verified": verified,
                    "geographical_applicability": country or "Global",
                }
            )
        return normalized
