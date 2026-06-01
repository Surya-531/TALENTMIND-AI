"""
Agent 2 – Candidate Understanding Agent
Parses candidate profiles and resume text to extract structured data.
"""
from typing import Dict, Any, List
from services.llm_client import llm_client

SYSTEM_PROMPT = """You are an expert HR analyst and talent evaluator.
Your task is to deeply understand candidate profiles and resumes.
Extract structured information accurately and comprehensively."""


async def run(candidate_data: Dict[str, Any]) -> Dict[str, Any]:
    """
    Analyze candidate profile + resume text and return enriched structured data.

    Returns comprehensive candidate profile with enriched analysis.
    """
    resume_text = candidate_data.get("resume_text", "")
    skills = candidate_data.get("skills", [])
    work_experience = candidate_data.get("work_experience", [])
    projects = candidate_data.get("projects", [])
    certifications = candidate_data.get("certifications", [])
    achievements = candidate_data.get("achievements", [])
    total_years = candidate_data.get("total_experience_years", 0)

    # Build a comprehensive profile text
    profile_text = _build_profile_text(candidate_data)

    prompt = f"""Analyze this candidate's profile and extract structured information.

Candidate Profile:
{profile_text}

{f"Resume Text:{chr(10)}{resume_text[:3000]}" if resume_text else ""}

Return a JSON object with exactly these keys:
{{
  "extracted_skills": ["comprehensive list of all technical skills identified"],
  "skill_categories": {{
    "programming_languages": [],
    "frameworks": [],
    "cloud_platforms": [],
    "databases": [],
    "tools": [],
    "methodologies": []
  }},
  "seniority_level": "junior | mid | senior | lead | principal | staff",
  "primary_domain": "primary domain expertise (e.g. Backend, ML, Frontend, DevOps)",
  "secondary_domains": ["other domains"],
  "project_quality_assessment": "brief assessment of project quality and complexity",
  "notable_achievements": ["key achievements or highlights"],
  "communication_indicators": "signals of communication/leadership from profile",
  "overall_profile_summary": "2-3 sentence expert summary of this candidate"
}}"""

    try:
        result = await llm_client.chat_json(prompt=prompt, system=SYSTEM_PROMPT)
        defaults = {
            "extracted_skills": skills,
            "skill_categories": {},
            "seniority_level": _estimate_seniority(total_years),
            "primary_domain": "Software Engineering",
            "secondary_domains": [],
            "project_quality_assessment": "Projects present",
            "notable_achievements": achievements,
            "communication_indicators": "Not assessed",
            "overall_profile_summary": f"Candidate with {total_years} years experience.",
        }
        return {**defaults, **result}
    except Exception as e:
        return _fallback_analysis(candidate_data)


def _build_profile_text(data: Dict[str, Any]) -> str:
    lines = []
    lines.append(f"Name: {data.get('full_name', 'Unknown')}")
    lines.append(f"Total Experience: {data.get('total_experience_years', 0)} years")
    lines.append(f"Education: {data.get('education', 'Not provided')}")
    lines.append(f"Location: {data.get('location', 'Not provided')}")

    skills = data.get("skills", [])
    if skills:
        lines.append(f"Skills: {', '.join(skills)}")

    certs = data.get("certifications", [])
    if certs:
        lines.append(f"Certifications: {', '.join(certs)}")

    work_exp = data.get("work_experience", [])
    if work_exp:
        lines.append("\nWork Experience:")
        for exp in work_exp:
            lines.append(f"  - {exp.get('role')} at {exp.get('company')} "
                         f"({exp.get('start_date')} - {exp.get('end_date', 'Present')})")
            if exp.get("description"):
                lines.append(f"    {exp['description'][:200]}")

    projects = data.get("projects", [])
    if projects:
        lines.append("\nProjects:")
        for proj in projects:
            techs = ", ".join(proj.get("technologies", []))
            lines.append(f"  - {proj.get('name')}: {proj.get('description', '')[:150]}")
            if techs:
                lines.append(f"    Tech: {techs}")

    achievements = data.get("achievements", [])
    if achievements:
        lines.append(f"\nAchievements: {'; '.join(achievements)}")

    return "\n".join(lines)


def _estimate_seniority(years: float) -> str:
    if years < 2:
        return "junior"
    elif years < 4:
        return "mid"
    elif years < 7:
        return "senior"
    elif years < 10:
        return "lead"
    else:
        return "principal"


def _fallback_analysis(data: Dict[str, Any]) -> Dict[str, Any]:
    years = data.get("total_experience_years", 0)
    return {
        "extracted_skills": data.get("skills", []),
        "skill_categories": {},
        "seniority_level": _estimate_seniority(years),
        "primary_domain": "Software Engineering",
        "secondary_domains": [],
        "project_quality_assessment": f"{len(data.get('projects', []))} projects found",
        "notable_achievements": data.get("achievements", []),
        "communication_indicators": "Not assessed",
        "overall_profile_summary": f"Candidate with {years} years of experience.",
    }
