from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from datetime import datetime
import uuid


# ── Auth ──────────────────────────────────────────────────────────────────────

class UserCreate(BaseModel):
    email: str
    password: str
    full_name: str


class UserLogin(BaseModel):
    email: str
    password: str


class UserOut(BaseModel):
    id: str
    email: str
    full_name: str


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


# ── Job Description ───────────────────────────────────────────────────────────

class JobCreate(BaseModel):
    title: str
    company: str = ""
    description: str
    department: str = ""
    location: str = ""


class JobOut(BaseModel):
    id: str
    title: str
    company: str
    description: str
    department: str
    location: str
    created_at: str
    analysis: Optional[Dict[str, Any]] = None


# ── Candidate ─────────────────────────────────────────────────────────────────

class WorkExperience(BaseModel):
    company: str
    role: str
    start_date: str
    end_date: str = "Present"
    description: str = ""


class Project(BaseModel):
    name: str
    description: str
    technologies: List[str] = []
    url: str = ""


class CandidateCreate(BaseModel):
    full_name: str
    email: str
    phone: str = ""
    location: str = ""
    linkedin_url: str = ""
    github_url: str = ""
    kaggle_url: str = ""
    leetcode_url: str = ""
    portfolio_url: str = ""
    skills: List[str] = []
    certifications: List[str] = []
    education: str = ""
    total_experience_years: float = 0
    work_experience: List[WorkExperience] = []
    projects: List[Project] = []
    achievements: List[str] = []
    github_repos: int = 0
    github_commits_approx: int = 0
    open_source_contributions: int = 0
    leetcode_problems_solved: int = 0
    kaggle_competitions: int = 0
    resume_text: str = ""


class CandidateOut(BaseModel):
    id: str
    full_name: str
    email: str
    phone: str
    location: str
    linkedin_url: str
    github_url: str
    skills: List[str]
    certifications: List[str]
    education: str
    total_experience_years: float
    work_experience: List[Dict]
    projects: List[Dict]
    achievements: List[str]
    github_repos: int
    github_commits_approx: int
    leetcode_problems_solved: int
    created_at: str


# ── Ranking ───────────────────────────────────────────────────────────────────

class RankRequest(BaseModel):
    job_id: str
    candidate_ids: Optional[List[str]] = None  # None = rank all


class ScoreBreakdown(BaseModel):
    semantic_score: float
    experience_score: float
    career_score: float
    behavioral_score: float
    project_score: float
    final_score: float


class RankedCandidate(BaseModel):
    rank: int
    candidate_id: str
    candidate_name: str
    email: str
    final_score: float
    score_breakdown: ScoreBreakdown
    strengths: List[str]
    weaknesses: List[str]
    skill_gaps: List[str]
    recommendation: str
    career_insights: str
    why_selected: str


class RankingResult(BaseModel):
    job_id: str
    job_title: str
    ranked_candidates: List[RankedCandidate]
    created_at: str
    total_candidates: int


# ── Analytics ─────────────────────────────────────────────────────────────────

class AnalyticsOut(BaseModel):
    total_candidates: int
    total_jobs: int
    total_rankings: int
    avg_score: float
    top_skills_demand: List[Dict[str, Any]]
    score_distribution: List[Dict[str, Any]]
