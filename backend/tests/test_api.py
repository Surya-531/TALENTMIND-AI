"""
TalentMind AI – Backend Tests
Run: pytest tests/ -v
"""
import pytest
import asyncio
from fastapi.testclient import TestClient
import sys, os

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

# Set dummy env before importing app
os.environ.setdefault("OPENROUTER_API_KEY", "test-key")
os.environ.setdefault("JWT_SECRET_KEY", "test-secret")

from main import app
from models import store

client = TestClient(app)


# ── Fixtures ──────────────────────────────────────────────────────────────────

@pytest.fixture(autouse=True)
def clear_store():
    """Reset in-memory store before each test."""
    for col in ["users", "jobs", "candidates", "rankings"]:
        store.get_collection(col).clear()
    yield


# ── Health ────────────────────────────────────────────────────────────────────

def test_health():
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json()["status"] == "healthy"


def test_root():
    r = client.get("/")
    assert r.status_code == 200
    assert r.json()["app"] == "TalentMind AI"


# ── Jobs ──────────────────────────────────────────────────────────────────────

def test_create_job():
    r = client.post("/jobs/", json={
        "title": "Senior ML Engineer",
        "company": "Acme Corp",
        "description": "We need a Python ML engineer with 5+ years experience in deep learning, AWS, and MLOps.",
        "department": "Engineering",
        "location": "Remote",
    })
    assert r.status_code == 200
    data = r.json()
    assert data["title"] == "Senior ML Engineer"
    assert "id" in data


def test_list_jobs_empty():
    r = client.get("/jobs/")
    assert r.status_code == 200
    assert r.json() == []


def test_list_jobs():
    client.post("/jobs/", json={"title": "Job A", "description": "Python developer needed"})
    client.post("/jobs/", json={"title": "Job B", "description": "React developer needed"})
    r = client.get("/jobs/")
    assert r.status_code == 200
    assert len(r.json()) == 2


def test_get_job():
    create = client.post("/jobs/", json={"title": "Data Scientist", "description": "ML role"})
    job_id = create.json()["id"]
    r = client.get(f"/jobs/{job_id}")
    assert r.status_code == 200
    assert r.json()["id"] == job_id


def test_get_job_not_found():
    r = client.get("/jobs/nonexistent-id")
    assert r.status_code == 404


def test_delete_job():
    create = client.post("/jobs/", json={"title": "Temp Job", "description": "Delete me"})
    job_id = create.json()["id"]
    r = client.delete(f"/jobs/{job_id}")
    assert r.status_code == 200
    assert client.get(f"/jobs/{job_id}").status_code == 404


# ── Candidates ────────────────────────────────────────────────────────────────

SAMPLE_CANDIDATE = {
    "full_name": "Alice Smith",
    "email": "alice@example.com",
    "phone": "+1-555-0101",
    "location": "San Francisco, CA",
    "linkedin_url": "https://linkedin.com/in/alice",
    "github_url": "https://github.com/alice",
    "skills": ["Python", "TensorFlow", "AWS", "Docker", "SQL"],
    "certifications": ["AWS Solutions Architect", "Google Cloud ML Engineer"],
    "education": "M.S. Computer Science, Stanford",
    "total_experience_years": 6,
    "work_experience": [
        {
            "company": "TechCorp",
            "role": "Senior ML Engineer",
            "start_date": "2021-01",
            "end_date": "Present",
            "description": "Led ML infrastructure team, deployed models to production"
        },
        {
            "company": "StartupAI",
            "role": "ML Engineer",
            "start_date": "2018-06",
            "end_date": "2021-01",
            "description": "Built recommendation systems using collaborative filtering"
        }
    ],
    "projects": [
        {
            "name": "MLOps Platform",
            "description": "Built end-to-end ML pipeline with feature store, model registry",
            "technologies": ["Python", "Airflow", "MLflow", "AWS"],
            "url": "https://github.com/alice/mlops"
        }
    ],
    "achievements": ["Published 3 ML papers", "Won internal hackathon 2022"],
    "github_repos": 35,
    "github_commits_approx": 800,
    "open_source_contributions": 5,
    "leetcode_problems_solved": 200,
    "kaggle_competitions": 3,
}


def test_create_candidate():
    r = client.post("/candidates/", json=SAMPLE_CANDIDATE)
    assert r.status_code == 200
    data = r.json()
    assert data["full_name"] == "Alice Smith"
    assert "id" in data
    assert "Python" in data["skills"]


def test_list_candidates():
    client.post("/candidates/", json=SAMPLE_CANDIDATE)
    r = client.get("/candidates/")
    assert r.status_code == 200
    assert len(r.json()) == 1


def test_get_candidate():
    create = client.post("/candidates/", json=SAMPLE_CANDIDATE)
    cid = create.json()["id"]
    r = client.get(f"/candidates/{cid}")
    assert r.status_code == 200
    assert r.json()["email"] == "alice@example.com"


def test_delete_candidate():
    create = client.post("/candidates/", json=SAMPLE_CANDIDATE)
    cid = create.json()["id"]
    assert client.delete(f"/candidates/{cid}").status_code == 200
    assert client.get(f"/candidates/{cid}").status_code == 404


# ── Store ─────────────────────────────────────────────────────────────────────

def test_store_insert_find():
    from models.store import insert, find_by_id, find_all, count
    insert("candidates", "c1", {"name": "Test"})
    assert find_by_id("candidates", "c1") == {"name": "Test"}
    assert count("candidates") == 1
    assert len(find_all("candidates")) == 1


def test_store_update():
    from models.store import insert, update, find_by_id
    insert("jobs", "j1", {"title": "Old"})
    update("jobs", "j1", {"title": "New"})
    assert find_by_id("jobs", "j1")["title"] == "New"


def test_store_delete():
    from models.store import insert, delete, find_by_id
    insert("jobs", "j2", {"title": "Delete me"})
    assert delete("jobs", "j2")
    assert find_by_id("jobs", "j2") is None


# ── Analytics ─────────────────────────────────────────────────────────────────

def test_analytics_empty():
    r = client.get("/analytics/")
    assert r.status_code == 200
    data = r.json()
    assert data["total_candidates"] == 0
    assert data["total_jobs"] == 0
    assert data["avg_score"] == 0


def test_analytics_with_data():
    client.post("/candidates/", json=SAMPLE_CANDIDATE)
    client.post("/jobs/", json={"title": "ML Role", "description": "Python ML engineer"})
    r = client.get("/analytics/")
    assert r.status_code == 200
    data = r.json()
    assert data["total_candidates"] == 1
    assert data["total_jobs"] == 1


# ── CSV Export ────────────────────────────────────────────────────────────────

def test_csv_export():
    from utils.csv_export import export_rankings_csv
    mock_result = {
        "id": "test-id",
        "job_title": "ML Engineer",
        "ranked_candidates": [
            {
                "rank": 1,
                "candidate_id": "c1",
                "candidate_name": "Alice Smith",
                "email": "alice@example.com",
                "final_score": 88.5,
                "score_breakdown": {
                    "semantic_score": 90, "experience_score": 85,
                    "career_score": 88, "behavioral_score": 80, "project_score": 92
                },
                "recommendation": "STRONG_YES – Excellent fit",
                "strengths": ["Strong ML background", "Active GitHub"],
                "weaknesses": ["Limited MLOps"],
                "skill_gaps": [],
                "why_selected": "Excellent candidate",
            }
        ]
    }
    csv = export_rankings_csv(mock_result)
    assert "Alice Smith" in csv
    assert "88.5" in csv
    assert "STRONG_YES" in csv
    assert "Rank" in csv


# ── Scoring logic ─────────────────────────────────────────────────────────────

def test_career_agent_rule_scoring():
    """Test career agent rule-based scoring without LLM."""
    import asyncio
    from agents.career_intelligence_agent import _compute_rule_scores

    work_exp = [
        {"role": "Junior Developer", "company": "A", "description": "coding"},
        {"role": "Senior Engineer", "company": "B", "description": "led team"},
        {"role": "Lead Engineer", "company": "C", "description": "managed 5 engineers"},
    ]
    result = _compute_rule_scores(work_exp, 6)
    assert result["career_growth_score"] >= 60
    assert result["stability_score"] > 0
    assert result["leadership_score"] > 10
    assert result["progression_pattern"] in ["strong_upward", "steady_growth", "lateral_movement", "early_stage"]


def test_behavioral_scoring():
    """Test behavioral agent scoring logic."""
    from agents.behavioral_signal_agent import _compute_behavioral_scores

    candidate = {
        "github_url": "https://github.com/user",
        "github_repos": 40,
        "github_commits_approx": 500,
        "open_source_contributions": 8,
        "leetcode_problems_solved": 150,
        "kaggle_competitions": 2,
        "certifications": ["AWS Certified", "Google Cloud"],
        "projects": [{"name": "p1"}, {"name": "p2"}, {"name": "p3"}],
        "achievements": ["award1", "award2"],
        "portfolio_url": "https://portfolio.dev",
        "linkedin_url": "https://linkedin.com/in/user",
    }
    result = _compute_behavioral_scores(candidate)
    assert result["github_score"] > 50
    assert result["learning_score"] > 30
    assert result["overall_behavioral_score"] > 40
    assert len(result["highlights"]) > 0


def test_embedding_similarity():
    """Test that semantically similar texts score higher."""
    from services.embedding_service import cosine_similarity_score

    score_similar = cosine_similarity_score(
        "Python machine learning deep learning neural networks",
        "Python ML engineer with deep learning experience"
    )
    score_different = cosine_similarity_score(
        "Python machine learning deep learning",
        "JavaScript frontend React developer"
    )
    assert score_similar > score_different
    assert 0 <= score_similar <= 1
    assert 0 <= score_different <= 1
