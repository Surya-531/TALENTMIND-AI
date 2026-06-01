"""
Agent 5 – Candidate Ranking Agent
Combines all agent outputs + semantic similarity to produce the final ranking.
"""
from typing import Dict, Any, List
from services.llm_client import llm_client
from services.embedding_service import cosine_similarity_score

SYSTEM_PROMPT = """You are a senior technical recruiter with 15 years of experience.
Your job is to produce fair, explainable hiring recommendations based on holistic
candidate evaluation. Be specific, concrete, and actionable."""


async def run(
    job_analysis: Dict[str, Any],
    candidate_data: Dict[str, Any],
    candidate_understanding: Dict[str, Any],
    career_scores: Dict[str, Any],
    behavioral_scores: Dict[str, Any],
) -> Dict[str, Any]:
    """
    Produce the final ranking score and explanation for one candidate.

    Returns:
        {
            final_score, score_breakdown, strengths, weaknesses,
            skill_gaps, recommendation, career_insights, why_selected
        }
    """
    # ── Step 1: Semantic similarity score ─────────────────────────────────────
    semantic_score = await _compute_semantic_score(job_analysis, candidate_data)

    # ── Step 2: Experience score ───────────────────────────────────────────────
    experience_score = _compute_experience_score(
        job_analysis, candidate_data, candidate_understanding
    )

    # ── Step 3: Career score (from Agent 3) ───────────────────────────────────
    career_score = int(
        0.5 * career_scores.get("career_growth_score", 50) +
        0.3 * career_scores.get("stability_score", 50) +
        0.2 * career_scores.get("leadership_score", 50)
    )

    # ── Step 4: Behavioral score (from Agent 4) ────────────────────────────────
    behavioral_score = behavioral_scores.get("overall_behavioral_score", 50)

    # ── Step 5: Project quality score ─────────────────────────────────────────
    project_score = _compute_project_score(candidate_data, job_analysis)

    # ── Step 6: Weighted final score ──────────────────────────────────────────
    final_score = (
        0.40 * semantic_score +
        0.20 * experience_score +
        0.15 * career_score +
        0.15 * behavioral_score +
        0.10 * project_score
    )
    final_score = min(round(final_score, 1), 100.0)

    # ── Step 7: Skill gap analysis ─────────────────────────────────────────────
    required_skills = job_analysis.get("required_skills", [])
    candidate_skills = set(s.lower() for s in candidate_data.get("skills", []))
    extracted_skills = set(s.lower() for s in candidate_understanding.get("extracted_skills", []))
    all_candidate_skills = candidate_skills | extracted_skills

    skill_gaps = [
        skill for skill in required_skills
        if not any(skill.lower() in s for s in all_candidate_skills)
    ]

    # ── Step 8: LLM explanation ────────────────────────────────────────────────
    explanation = await _generate_explanation(
        job_analysis=job_analysis,
        candidate_data=candidate_data,
        candidate_understanding=candidate_understanding,
        career_scores=career_scores,
        behavioral_scores=behavioral_scores,
        scores={
            "semantic": semantic_score,
            "experience": experience_score,
            "career": career_score,
            "behavioral": behavioral_score,
            "project": project_score,
            "final": final_score,
        },
        skill_gaps=skill_gaps,
    )

    return {
        "final_score": final_score,
        "score_breakdown": {
            "semantic_score": round(semantic_score, 1),
            "experience_score": round(experience_score, 1),
            "career_score": round(career_score, 1),
            "behavioral_score": round(behavioral_score, 1),
            "project_score": round(project_score, 1),
            "final_score": final_score,
        },
        "strengths": explanation.get("strengths", []),
        "weaknesses": explanation.get("weaknesses", []),
        "skill_gaps": skill_gaps[:5],
        "recommendation": explanation.get("recommendation", ""),
        "career_insights": career_scores.get("insights", ""),
        "why_selected": explanation.get("why_selected", ""),
    }


async def _compute_semantic_score(
    job_analysis: Dict[str, Any],
    candidate_data: Dict[str, Any],
) -> float:
    """Compute semantic similarity between JD requirements and candidate profile."""
    # Build JD text from analysis
    jd_text_parts = []
    jd_text_parts.extend(job_analysis.get("required_skills", []))
    jd_text_parts.extend(job_analysis.get("preferred_skills", []))
    jd_text_parts.append(job_analysis.get("experience_required", ""))
    jd_text_parts.extend(job_analysis.get("domain_expertise", []))
    jd_text_parts.extend(job_analysis.get("key_responsibilities", []))
    jd_text = " ".join(jd_text_parts)

    # Build candidate text
    candidate_text_parts = []
    candidate_text_parts.extend(candidate_data.get("skills", []))
    candidate_text_parts.extend(candidate_data.get("certifications", []))
    for proj in candidate_data.get("projects", []):
        candidate_text_parts.append(proj.get("description", ""))
        candidate_text_parts.extend(proj.get("technologies", []))
    for exp in candidate_data.get("work_experience", []):
        candidate_text_parts.append(exp.get("description", ""))
    if candidate_data.get("resume_text"):
        candidate_text_parts.append(candidate_data["resume_text"][:1000])
    candidate_text = " ".join(candidate_text_parts)

    if not jd_text.strip() or not candidate_text.strip():
        return 50.0

    similarity = cosine_similarity_score(jd_text, candidate_text)
    # Scale to 0-100
    return round(similarity * 100, 2)


def _compute_experience_score(
    job_analysis: Dict[str, Any],
    candidate_data: Dict[str, Any],
    candidate_understanding: Dict[str, Any],
) -> float:
    """Score how well candidate experience matches job requirements."""
    required_years = job_analysis.get("experience_years_min", 0)
    candidate_years = candidate_data.get("total_experience_years", 0)

    if required_years <= 0:
        # No specific requirement – just normalize by years
        score = min(candidate_years * 10, 100)
    else:
        ratio = candidate_years / required_years
        if ratio >= 1.5:
            score = 100
        elif ratio >= 1.0:
            score = 90
        elif ratio >= 0.8:
            score = 75
        elif ratio >= 0.5:
            score = 55
        else:
            score = max(20, ratio * 60)

    # Adjust for seniority alignment
    seniority = candidate_understanding.get("seniority_level", "mid")
    req_leadership = job_analysis.get("leadership_level", "none")

    if req_leadership in ["manager", "director"] and seniority in ["lead", "principal"]:
        score = min(score + 10, 100)
    elif req_leadership == "team-lead" and seniority in ["senior", "lead"]:
        score = min(score + 5, 100)

    return round(score, 1)


def _compute_project_score(
    candidate_data: Dict[str, Any],
    job_analysis: Dict[str, Any],
) -> float:
    """Score project quality and relevance."""
    projects = candidate_data.get("projects", [])
    if not projects:
        return 20.0

    required_skills = [s.lower() for s in job_analysis.get("required_skills", [])]
    score = min(len(projects) * 15, 50)  # Base for having projects

    # Bonus for relevant projects
    for proj in projects:
        proj_text = (proj.get("description", "") + " " +
                     " ".join(proj.get("technologies", []))).lower()
        matches = sum(1 for skill in required_skills if skill in proj_text)
        score += matches * 5

    return min(round(score, 1), 100.0)


async def _generate_explanation(
    job_analysis: Dict[str, Any],
    candidate_data: Dict[str, Any],
    candidate_understanding: Dict[str, Any],
    career_scores: Dict[str, Any],
    behavioral_scores: Dict[str, Any],
    scores: Dict[str, Any],
    skill_gaps: List[str],
) -> Dict[str, Any]:
    """Generate recruiter-ready explanation using LLM."""
    prompt = f"""As a senior technical recruiter, write a concise hiring assessment.

Job Requirements:
- Required Skills: {', '.join(job_analysis.get('required_skills', [])[:8])}
- Experience Needed: {job_analysis.get('experience_required', 'Not specified')}
- Leadership: {job_analysis.get('leadership_level', 'none')}
- Domain: {', '.join(job_analysis.get('domain_expertise', []))}

Candidate: {candidate_data.get('full_name', 'Candidate')}
- Experience: {candidate_data.get('total_experience_years', 0)} years
- Skills: {', '.join(candidate_data.get('skills', [])[:10])}
- Seniority: {candidate_understanding.get('seniority_level', 'mid')}
- Career Pattern: {career_scores.get('progression_pattern', 'unknown')}
- Career Velocity: {career_scores.get('career_velocity', 'unknown')}
- GitHub Score: {behavioral_scores.get('github_score', 0)}/100
- Learning Score: {behavioral_scores.get('learning_score', 0)}/100
- Profile Summary: {candidate_understanding.get('overall_profile_summary', '')}

Scores (0-100):
- Semantic Match: {scores['semantic']:.1f}
- Experience Match: {scores['experience']:.1f}
- Career Score: {scores['career']:.1f}
- Behavioral Score: {scores['behavioral']:.1f}
- Project Score: {scores['project']:.1f}
- FINAL SCORE: {scores['final']:.1f}

Skill Gaps: {', '.join(skill_gaps) if skill_gaps else 'None identified'}

Return JSON:
{{
  "why_selected": "1-2 sentences on the single strongest reason to consider this candidate",
  "strengths": ["3-5 specific strengths relevant to the role"],
  "weaknesses": ["2-3 specific weaknesses or concerns"],
  "recommendation": "STRONG_YES | YES | MAYBE | NO – followed by one sentence reason"
}}"""

    try:
        return await llm_client.chat_json(prompt=prompt, system=SYSTEM_PROMPT)
    except Exception:
        # Fallback explanation
        score = scores["final"]
        if score >= 80:
            rec = "STRONG_YES – Excellent overall fit"
        elif score >= 65:
            rec = "YES – Good fit with minor gaps"
        elif score >= 50:
            rec = "MAYBE – Moderate fit, review carefully"
        else:
            rec = "NO – Significant gaps identified"

        return {
            "why_selected": candidate_understanding.get("overall_profile_summary", ""),
            "strengths": behavioral_scores.get("highlights", [])[:3],
            "weaknesses": [f"Skill gap: {g}" for g in skill_gaps[:2]],
            "recommendation": rec,
        }
