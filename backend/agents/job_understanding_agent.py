"""
Agent 1 – Job Understanding Agent
Parses job descriptions and extracts structured requirements.
"""
from typing import Dict, Any
from services.llm_client import llm_client

SYSTEM_PROMPT = """You are an expert technical recruiter and job analyst.
Your task is to deeply understand job descriptions and extract structured requirements.
Be thorough and precise. Extract both explicit and implicit requirements."""


async def run(job_description: str, job_title: str = "") -> Dict[str, Any]:
    """
    Analyze a job description and return structured requirements.

    Returns:
        {
            required_skills, preferred_skills, experience_required,
            leadership_level, communication_level, domain_expertise,
            key_responsibilities, ideal_candidate_summary
        }
    """
    prompt = f"""Analyze this job description and extract structured requirements.

Job Title: {job_title}

Job Description:
{job_description}

Return a JSON object with exactly these keys:
{{
  "required_skills": ["list of must-have technical skills"],
  "preferred_skills": ["list of nice-to-have skills"],
  "experience_required": "e.g. 5+ years in backend development",
  "experience_years_min": 0,
  "leadership_level": "none | team-lead | manager | director | executive",
  "communication_level": "basic | intermediate | strong | executive",
  "domain_expertise": ["list of domain areas like: fintech, healthcare, ML, etc."],
  "key_responsibilities": ["top 5 responsibilities"],
  "education_requirement": "e.g. Bachelor's in CS or equivalent",
  "ideal_candidate_summary": "2-3 sentence description of the ideal candidate"
}}"""

    try:
        result = await llm_client.chat_json(prompt=prompt, system=SYSTEM_PROMPT)
        # Ensure all keys exist with defaults
        defaults = {
            "required_skills": [],
            "preferred_skills": [],
            "experience_required": "Not specified",
            "experience_years_min": 0,
            "leadership_level": "none",
            "communication_level": "intermediate",
            "domain_expertise": [],
            "key_responsibilities": [],
            "education_requirement": "Not specified",
            "ideal_candidate_summary": "",
        }
        return {**defaults, **result}
    except Exception as e:
        # Fallback: basic keyword extraction
        return _fallback_extraction(job_description, job_title)


def _fallback_extraction(jd: str, title: str) -> Dict[str, Any]:
    """Rule-based fallback if LLM fails."""
    jd_lower = jd.lower()
    skills = []
    tech_keywords = [
        "python", "java", "javascript", "typescript", "react", "node.js",
        "aws", "gcp", "azure", "docker", "kubernetes", "sql", "nosql",
        "machine learning", "deep learning", "tensorflow", "pytorch",
        "fastapi", "django", "spring", "go", "rust", "c++", "scala",
    ]
    for kw in tech_keywords:
        if kw in jd_lower:
            skills.append(kw)

    import re
    years_match = re.search(r'(\d+)\+?\s*years?', jd_lower)
    exp = f"{years_match.group(1)}+ years" if years_match else "Not specified"

    return {
        "required_skills": skills[:10],
        "preferred_skills": [],
        "experience_required": exp,
        "experience_years_min": int(years_match.group(1)) if years_match else 0,
        "leadership_level": "team-lead" if "lead" in jd_lower else "none",
        "communication_level": "strong" if "communication" in jd_lower else "intermediate",
        "domain_expertise": [],
        "key_responsibilities": [],
        "education_requirement": "Bachelor's degree preferred",
        "ideal_candidate_summary": f"Candidate for {title} role.",
    }
