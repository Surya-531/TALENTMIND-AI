import json
import uuid
from datetime import datetime
from typing import List

from fastapi import APIRouter, HTTPException, UploadFile, File, Form, status

from models.schemas import CandidateCreate, CandidateOut, WorkExperience, Project
from models import store
from services.resume_parser import parse_resume
from services.llm_client import llm_client

router = APIRouter(prefix="/candidates", tags=["candidates"])

RESUME_EXTRACT_SYSTEM = """You are an expert resume parser. Extract structured data from resume text.
Return ONLY valid JSON."""


@router.post("/", response_model=CandidateOut)
async def create_candidate(candidate_in: CandidateCreate):
    """Create a candidate from a filled profile form."""
    candidate_id = str(uuid.uuid4())
    candidate = {
        "id": candidate_id,
        **candidate_in.model_dump(),
        "created_at": datetime.utcnow().isoformat(),
    }
    # Serialize nested objects
    candidate["work_experience"] = [
        w.model_dump() if hasattr(w, "model_dump") else w
        for w in candidate_in.work_experience
    ]
    candidate["projects"] = [
        p.model_dump() if hasattr(p, "model_dump") else p
        for p in candidate_in.projects
    ]
    store.insert("candidates", candidate_id, candidate)
    return candidate


@router.post("/upload-resume", response_model=CandidateOut)
async def upload_resume(
    full_name: str = Form(...),
    email: str = Form(...),
    phone: str = Form(""),
    location: str = Form(""),
    linkedin_url: str = Form(""),
    github_url: str = Form(""),
    github_repos: int = Form(0),
    github_commits_approx: int = Form(0),
    open_source_contributions: int = Form(0),
    kaggle_url: str = Form(""),
    kaggle_competitions: int = Form(0),
    leetcode_url: str = Form(""),
    leetcode_problems_solved: int = Form(0),
    portfolio_url: str = Form(""),
    total_experience_years: float = Form(0),
    file: UploadFile = File(None),
):
    """Upload a resume file + basic profile info. AI extracts structured data."""
    resume_text = ""
    if file and file.filename:
        content = await file.read()
        resume_text = parse_resume(file.filename, content)

    # Extract structured data from resume with LLM
    skills, certs, work_exp, projects, achievements, education = (
        [], [], [], [], [], ""
    )

    if resume_text.strip():
        try:
            extracted = await _extract_resume_data(resume_text)
            skills = extracted.get("skills", [])
            certs = extracted.get("certifications", [])
            work_exp = extracted.get("work_experience", [])
            projects = extracted.get("projects", [])
            achievements = extracted.get("achievements", [])
            education = extracted.get("education", "")
        except Exception as e:
            print(f"Resume extraction error: {e}")

    candidate_id = str(uuid.uuid4())
    candidate = {
        "id": candidate_id,
        "full_name": full_name,
        "email": email,
        "phone": phone,
        "location": location,
        "linkedin_url": linkedin_url,
        "github_url": github_url,
        "kaggle_url": kaggle_url,
        "leetcode_url": leetcode_url,
        "portfolio_url": portfolio_url,
        "skills": skills,
        "certifications": certs,
        "education": education,
        "total_experience_years": total_experience_years,
        "work_experience": work_exp,
        "projects": projects,
        "achievements": achievements,
        "github_repos": github_repos,
        "github_commits_approx": github_commits_approx,
        "open_source_contributions": open_source_contributions,
        "kaggle_competitions": kaggle_competitions,
        "leetcode_problems_solved": leetcode_problems_solved,
        "resume_text": resume_text,
        "created_at": datetime.utcnow().isoformat(),
    }
    store.insert("candidates", candidate_id, candidate)
    return candidate


@router.post("/bulk-upload")
async def bulk_upload_resumes(
    files: List[UploadFile] = File(...),
):
    """Upload multiple resumes. Each parsed with AI."""
    results = []
    errors = []

    for file in files:
        try:
            content = await file.read()
            resume_text = parse_resume(file.filename, content)

            # Extract name from filename as fallback
            name_from_file = file.filename.rsplit(".", 1)[0].replace("_", " ").replace("-", " ").title()

            extracted = {}
            try:
                extracted = await _extract_resume_data(resume_text)
            except Exception:
                pass

            candidate_id = str(uuid.uuid4())
            candidate = {
                "id": candidate_id,
                "full_name": extracted.get("full_name", name_from_file),
                "email": extracted.get("email", ""),
                "phone": extracted.get("phone", ""),
                "location": extracted.get("location", ""),
                "linkedin_url": "",
                "github_url": "",
                "kaggle_url": "",
                "leetcode_url": "",
                "portfolio_url": "",
                "skills": extracted.get("skills", []),
                "certifications": extracted.get("certifications", []),
                "education": extracted.get("education", ""),
                "total_experience_years": extracted.get("total_experience_years", 0),
                "work_experience": extracted.get("work_experience", []),
                "projects": extracted.get("projects", []),
                "achievements": extracted.get("achievements", []),
                "github_repos": 0,
                "github_commits_approx": 0,
                "open_source_contributions": 0,
                "kaggle_competitions": 0,
                "leetcode_problems_solved": 0,
                "resume_text": resume_text,
                "created_at": datetime.utcnow().isoformat(),
            }
            store.insert("candidates", candidate_id, candidate)
            results.append({"id": candidate_id, "name": candidate["full_name"], "status": "ok"})
        except Exception as e:
            errors.append({"file": file.filename, "error": str(e)})

    return {"uploaded": len(results), "errors": len(errors), "results": results, "error_details": errors}


@router.get("/", response_model=List[CandidateOut])
async def list_candidates():
    candidates = store.find_all("candidates")
    return candidates


@router.get("/{candidate_id}", response_model=CandidateOut)
async def get_candidate(candidate_id: str):
    candidate = store.find_by_id("candidates", candidate_id)
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
    return candidate


@router.delete("/{candidate_id}")
async def delete_candidate(candidate_id: str):
    if not store.delete("candidates", candidate_id):
        raise HTTPException(status_code=404, detail="Candidate not found")
    return {"message": "Candidate deleted"}


async def _extract_resume_data(resume_text: str) -> dict:
    """Use LLM to extract structured data from raw resume text."""
    prompt = f"""Extract structured data from this resume text.

Resume:
{resume_text[:4000]}

Return JSON with these keys:
{{
  "full_name": "candidate full name",
  "email": "email address or empty string",
  "phone": "phone number or empty string",
  "location": "city, country or empty string",
  "education": "highest degree and institution",
  "total_experience_years": 0,
  "skills": ["list of technical skills"],
  "certifications": ["list of certifications"],
  "work_experience": [
    {{
      "company": "company name",
      "role": "job title",
      "start_date": "YYYY-MM or year",
      "end_date": "YYYY-MM or Present",
      "description": "brief description of responsibilities"
    }}
  ],
  "projects": [
    {{
      "name": "project name",
      "description": "what it does",
      "technologies": ["tech1", "tech2"]
    }}
  ],
  "achievements": ["notable achievements or awards"]
}}"""

    return await llm_client.chat_json(prompt=prompt, system=RESUME_EXTRACT_SYSTEM)
