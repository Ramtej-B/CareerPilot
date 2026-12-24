from __future__ import annotations

import math
import os
import sys
import tempfile
from pathlib import Path

os.environ.setdefault("RAG_EMBEDDING_BACKEND", "lightweight")
os.environ.setdefault("RAG_ENABLE_CHROMADB", "false")

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from db.database import CareerDatabase
from rag.dynamic_search import DynamicWebSearcher
from rag.pipeline import DualVectorRAGPipeline


class FakeWebSearcher(DynamicWebSearcher):
    """Deterministic stub web searcher for offline unit/eval tests."""

    def __init__(self, results=None):
        super().__init__(tavily_api_key="", provider="tavily")
        self._results = results or []
        self.calls = 0

    @property
    def active_provider(self) -> str:
        return "tavily"

    def search(self, query: str, country: str = "", max_results: int = 4):
        self.calls += 1
        return "tavily", list(self._results[:max_results])


def _make_pipeline(tmpdir: Path, web_searcher=None, enable_seed: bool = True) -> DualVectorRAGPipeline:
    db = CareerDatabase(db_path=tmpdir / "test.db")
    return DualVectorRAGPipeline(
        db=db,
        chroma_dir=tmpdir / "chroma",
        faiss_dir=tmpdir / "faiss",
        web_searcher=web_searcher or FakeWebSearcher(),
        enable_seed=enable_seed,
    )


def _ndcg_at_k(retrieved_ids: list[str], relevant_ids: set[str], k: int = 5) -> float:
    dcg = 0.0
    for i, rid in enumerate(retrieved_ids[:k], start=1):
        rel = 1.0 if rid in relevant_ids else 0.0
        if rel > 0:
            dcg += rel / math.log2(i + 1)
    ideal_hits = min(len(relevant_ids), k)
    idcg = sum(1.0 / math.log2(i + 1) for i in range(1, ideal_hits + 1))
    return (dcg / idcg) if idcg > 0 else 0.0


def test_ias_gis_regression():
    """Exact regression test for the reported bug."""
    with tempfile.TemporaryDirectory() as tmp:
        rag = _make_pipeline(Path(tmp), web_searcher=FakeWebSearcher())
        res = rag.retrieve_study_resources(
            query="GIS for Public Administration: Basics and Applications",
            career_goal="Indian Administrative Service",
            country="India",
            top_k=5,
            allow_web_search=False,
        )
        titles = [r["title"] for r in res["results"]]
        assert len(titles) >= 2, f"Expected relevant GIS/IAS resources, got: {titles}"
        joined = " | ".join(titles).lower()
        for forbidden in ("python, machine learning", "scikit-learn", "acm/ieee", "medical doctor", "mbbs", "neet"):
            assert forbidden not in joined, f"Irrelevant document leaked into IAS GIS results: {titles}"
        assert any(
            k in joined for k in ("bhuvan", "isro", "iirs", "nrsc", "gis", "swayam", "nptel")
        ), f"Expected authoritative GIS/India governance sources, got: {titles}"


def test_no_match_rejects_all_irrelevant():
    """Never return random unrelated docs just to fill top_k."""
    with tempfile.TemporaryDirectory() as tmp:
        rag = _make_pipeline(Path(tmp), web_searcher=FakeWebSearcher())
        res = rag.retrieve_study_resources(
            query="underwater basket weaving medieval taxidermy",
            career_goal="Artisan",
            top_k=5,
            allow_web_search=False,
        )
        assert res["results"] == [], f"Expected 0 results for no-match query, got: {res['results']}"
        assert res["rejected_count"] >= 0


def test_empty_kb_triggers_web_fallback():
    """Verify web fallback fires and ingests authoritative sources when KB is empty."""
    stub_results = [
        {
            "title": "ISRO Bhuvan GIS Guide for District Governance",
            "url": "https://bhuvan.nrsc.gov.in/gis-guide",
            "publisher": "NRSC / ISRO",
            "description": "How GIS and Bhuvan support Indian public administration and district planning.",
            "content": "ISRO Bhuvan provides geospatial GIS layers for Indian public administration, district planning, rural development, and disaster management.",
            "authority_score": 0.96,
            "verified": True,
            "geographical_applicability": "India",
            "resource_type": "Official Documentation",
            "difficulty_level": "Beginner",
            "language": "English",
            "cost_tier": "Free",
        }
    ]
    searcher = FakeWebSearcher(results=stub_results)
    with tempfile.TemporaryDirectory() as tmp:
        rag = _make_pipeline(Path(tmp), web_searcher=searcher, enable_seed=False)
        res = rag.retrieve_study_resources(
            query="GIS for Public Administration",
            career_goal="IAS",
            country="India",
            top_k=5,
            allow_web_search=True,
        )
        assert res["fallback_triggered"] is True
        assert searcher.calls >= 1
        assert len(res["results"]) == 1
        assert "Bhuvan" in res["results"][0]["title"]


def test_metadata_filters():
    with tempfile.TemporaryDirectory() as tmp:
        rag = _make_pipeline(Path(tmp))
        res = rag.retrieve_study_resources(
            query="GIS remote sensing",
            career_goal="IAS",
            country="India",
            resource_type="Course",
            cost_tier="Free",
            allow_web_search=False,
        )
        assert len(res["results"]) >= 1
        for item in res["results"]:
            assert item["resource_type"] == "Course"
            assert "free" in item["cost_tier"].lower()


def test_labeled_retrieval_evaluation():
    """Evaluate Precision@5, Recall@5, MRR, nDCG@5, and latency across diverse careers."""
    eval_cases = [
        {
            "query": "GIS for Public Administration: Basics and Applications",
            "career_goal": "Indian Administrative Service",
            "country": "India",
            "relevant": {"ISRO Bhuvan", "IIRS", "NRSC", "SWAYAM", "IGNOU", "NCERT"},
            "forbidden": {"Scikit-Learn", "ACM/IEEE", "Medical Doctor", "Physician", "DGCA", "Chartered Accountant"},
        },
        {
            "query": "UPSC Civil Services syllabus geography governance",
            "career_goal": "IPS",
            "country": "India",
            "relevant": {"UPSC", "IGNOU", "NCERT"},
            "forbidden": {"Scikit-Learn", "Quantum", "Photography", "Medical Doctor"},
        },
        {
            "query": "MBBS NEET medical licensing eligibility",
            "career_goal": "Doctor",
            "country": "India",
            "relevant": {"Medical Doctor (MBBS)"},
            "forbidden": {"ACM/IEEE", "Quantum", "Commercial Pilot", "Bhuvan"},
        },
        {
            "query": "AIBE Bar Council LLB advocate practice",
            "career_goal": "Lawyer",
            "country": "India",
            "relevant": {"Advocate & Legal Practice"},
            "forbidden": {"Quantum", "Photography", "Scikit-Learn"},
        },
        {
            "query": "ICAI CA articleship foundation final",
            "career_goal": "Chartered Accountant",
            "country": "India",
            "relevant": {"Chartered Accountant (CA)"},
            "forbidden": {"Quantum", "Medical Doctor", "Photography"},
        },
        {
            "query": "Qiskit quantum circuits algorithms linear algebra",
            "career_goal": "Quantum Computing Engineer",
            "country": "Global",
            "relevant": {"IBM Quantum & Qiskit"},
            "forbidden": {"Medical Doctor", "Bhuvan", "Chartered Accountant"},
        },
        {
            "query": "Python Scikit-Learn machine learning cross-validation",
            "career_goal": "Machine Learning Engineer",
            "country": "Global",
            "relevant": {"Scikit-Learn"},
            "forbidden": {"Medical Doctor", "Bhuvan", "Commercial Pilot"},
        },
        {
            "query": "DGCA CPL flight training air navigation meteorology",
            "career_goal": "Commercial Pilot",
            "country": "India",
            "relevant": {"Commercial Pilot Licensing"},
            "forbidden": {"Quantum", "Medical Doctor", "Scikit-Learn"},
        },
        {
            "query": "statics mechanics of materials structural engineering licensure",
            "career_goal": "Civil Engineer",
            "country": "Global",
            "relevant": {"Civil & Mechanical Engineering"},
            "forbidden": {"Medical Doctor", "Photography", "Advocate"},
        },
        {
            "query": "typography color theory grid layout visual hierarchy",
            "career_goal": "Graphic Designer",
            "country": "Global",
            "relevant": {"Visual Design, Typography"},
            "forbidden": {"Medical Doctor", "DGCA", "Chartered Accountant"},
        },
        {
            "query": "smartphone photography exposure triangle ISO composition",
            "career_goal": "Photographer",
            "country": "Global",
            "relevant": {"Smartphone & Digital Photography"},
            "forbidden": {"Medical Doctor", "Quantum", "Chartered Accountant"},
        },
    ]

    p5_list, r5_list, mrr_list, ndcg_list, latencies = [], [], [], [], []
    forbidden_hits = 0
    total_returned = 0

    with tempfile.TemporaryDirectory() as tmp:
        rag = _make_pipeline(Path(tmp))
        for case in eval_cases:
            res = rag.retrieve_study_resources(
                query=case["query"],
                career_goal=case["career_goal"],
                country=case["country"],
                top_k=5,
                allow_web_search=False,
            )
            latencies.append(res["latency_ms"])
            titles = [r["title"] for r in res["results"]]
            total_returned += len(titles)

            hit_flags = [
                any(rel_key.lower() in t.lower() for rel_key in case["relevant"])
                for t in titles
            ]
            for t in titles:
                if any(fk.lower() in t.lower() for fk in case["forbidden"]):
                    forbidden_hits += 1

            p5 = sum(hit_flags[:5]) / max(len(titles[:5]), 1) if titles else 0.0
            r5 = 1.0 if any(hit_flags[:5]) else 0.0
            rr = 0.0
            for idx, hit in enumerate(hit_flags[:5], start=1):
                if hit:
                    rr = 1.0 / idx
                    break

            mapped_ids = [f"hit_{i}" if hit_flags[i] else f"miss_{i}" for i in range(len(titles))]
            rel_set = {f"hit_{i}" for i in range(len(titles)) if hit_flags[i]} or {"__expected__"}
            ndcg = _ndcg_at_k(mapped_ids, rel_set, k=5)

            p5_list.append(p5)
            r5_list.append(r5)
            mrr_list.append(rr)
            ndcg_list.append(ndcg)

            assert r5 == 1.0, f"Missed expected relevant doc for '{case['query']}': got {titles}"

    avg_p5 = sum(p5_list) / len(p5_list)
    avg_r5 = sum(r5_list) / len(r5_list)
    avg_mrr = sum(mrr_list) / len(mrr_list)
    avg_ndcg = sum(ndcg_list) / len(ndcg_list)
    avg_lat = sum(latencies) / len(latencies)
    rejection_rate = 1.0 - (forbidden_hits / max(total_returned, 1))

    print(
        f"\n[RAG EVAL] Queries={len(eval_cases)} | P@5={avg_p5:.3f} | R@5={avg_r5:.3f} "
        f"| MRR={avg_mrr:.3f} | nDCG@5={avg_ndcg:.3f} | ForbiddenRejected={rejection_rate:.3f} "
        f"| ForbiddenLeaks={forbidden_hits}/{total_returned} | AvgLatency={avg_lat:.1f}ms"
    )
    assert forbidden_hits == 0, f"Expected 0 forbidden cross-domain leaks, got {forbidden_hits}"
    assert avg_mrr >= 0.85, f"Expected MRR >= 0.85, got {avg_mrr:.3f}"


if __name__ == "__main__":
    test_ias_gis_regression()
    test_no_match_rejects_all_irrelevant()
    test_empty_kb_triggers_web_fallback()
    test_metadata_filters()
    test_labeled_retrieval_evaluation()
    print("ALL RAG RETRIEVAL & REGRESSION TESTS PASSED.")
