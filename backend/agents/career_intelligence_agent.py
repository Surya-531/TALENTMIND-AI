"""
Agent 3 – Career Intelligence Agent
Analyzes career progression, growth trajectory, and stability.
"""
from typing import Dict, Any, List
from services.llm_client import llm_client

SYSTEM_PROMPT = """You are an expert career analyst and organizational psychologist.
Analyze career trajectories to identify growth patterns, leadership development,
and professional maturity. Be objective and data-driven."""


async def run(candidate_data: Dict[str, Any]) -> Dict[str, Any]:
    """
    Analyze career progression and return career intelligence scores.

    Returns:
        {
            career_growth_score, stability_score, leadership_score,
            progression_pattern, avg_tenure_years, role_evolution,
            career_velocity, insights
        }
    """
    work_experience = candidate_data.get("work_experience", [])
    total_years = candidate_data.get("total_experience_years", 0)
    achievements = candidate_data.get("achievements", [])

    # Rule-based scoring (fast, no LLM needed)
    rule_scores = _compute_rule_scores(work_experience, total_years)

    # If we have meaningful experience data, enrich with LLM
    if work_experience and len(work_experience) >= 2:
        try:
            llm_insights = await _get_llm_insights(
                work_experience, total_years, achievements
            )
            return {**rule_scores, **llm_insights}
        except Exception:
            pass

    return rule_scores


def _compute_rule_scores(
    work_experience: List[Dict], total_years: float
) -> Dict[str, Any]:
    """Rule-based career scoring – always runs."""

    if not work_experience:
        return {
            "career_growth_score": max(10, min(50, int(total_years * 8))),
            "stability_score": 50,
            "leadership_score": 10,
            "progression_pattern": "insufficient_data",
            "avg_tenure_years": 0,
            "role_evolution": [],
            "career_velocity": "unknown",
            "insights": "Limited career history available for analysis.",
        }

    # ── Stability Score ────────────────────────────────────────────────────────
    n_jobs = len(work_experience)
    if total_years > 0 and n_jobs > 0:
        avg_tenure = total_years / n_jobs
    else:
        avg_tenure = 0

    if avg_tenure >= 3:
        stability = 90
    elif avg_tenure >= 2:
        stability = 75
    elif avg_tenure >= 1:
        stability = 55
    else:
        stability = 30

    # ── Career Growth Score ────────────────────────────────────────────────────
    roles = [exp.get("role", "").lower() for exp in work_experience]
    seniority_map = {
        "intern": 0, "trainee": 1, "junior": 2, "associate": 2,
        "mid": 3, "developer": 3, "engineer": 3, "analyst": 3,
        "senior": 4, "lead": 5, "staff": 5, "principal": 6,
        "manager": 6, "architect": 6, "director": 7, "vp": 8, "head": 8,
        "cto": 9, "ceo": 9,
    }

    role_levels = []
    for role in roles:
        level = 3  # default mid
        for kw, lvl in seniority_map.items():
            if kw in role:
                level = lvl
                break
        role_levels.append(level)

    if len(role_levels) >= 2:
        growth = role_levels[-1] - role_levels[0]
        if growth >= 3:
            career_growth = 90
        elif growth >= 2:
            career_growth = 75
        elif growth >= 1:
            career_growth = 60
        elif growth == 0:
            career_growth = 45
        else:
            career_growth = 25  # demoted
    else:
        career_growth = min(50 + int(total_years * 5), 80)

    # ── Leadership Score ───────────────────────────────────────────────────────
    leadership_keywords = [
        "lead", "manager", "director", "head", "vp", "cto", "chief",
        "principal", "staff", "architect", "mentor", "managing", "led",
    ]
    leadership_score = 10
    all_text = " ".join(roles + [
        exp.get("description", "") for exp in work_experience
    ]).lower()

    for kw in leadership_keywords:
        if kw in all_text:
            leadership_score = min(leadership_score + 15, 95)

    # Bonus for multiple leadership roles
    lead_roles = sum(1 for r in roles if any(k in r for k in ["lead", "manager", "director", "head"]))
    leadership_score = min(leadership_score + lead_roles * 10, 95)

    # ── Progression Pattern ────────────────────────────────────────────────────
    if career_growth >= 75:
        pattern = "strong_upward"
    elif career_growth >= 55:
        pattern = "steady_growth"
    elif career_growth >= 40:
        pattern = "lateral_movement"
    else:
        pattern = "early_stage"

    # ── Career Velocity ────────────────────────────────────────────────────────
    if total_years > 0 and role_levels:
        velocity = role_levels[-1] / max(total_years, 1)
        if velocity >= 1.5:
            career_velocity = "fast"
        elif velocity >= 0.8:
            career_velocity = "average"
        else:
            career_velocity = "steady"
    else:
        career_velocity = "unknown"

    return {
        "career_growth_score": career_growth,
        "stability_score": stability,
        "leadership_score": leadership_score,
        "progression_pattern": pattern,
        "avg_tenure_years": round(avg_tenure, 1),
        "role_evolution": [exp.get("role", "") for exp in work_experience],
        "career_velocity": career_velocity,
        "insights": f"Analyzed {n_jobs} positions over {total_years} years.",
    }


async def _get_llm_insights(
    work_experience: List[Dict],
    total_years: float,
    achievements: List[str],
) -> Dict[str, Any]:
    """Enrich career analysis with LLM insights."""
    exp_text = "\n".join([
        f"- {e.get('role')} at {e.get('company')} "
        f"({e.get('start_date')} to {e.get('end_date', 'Present')}): "
        f"{e.get('description', '')[:150]}"
        for e in work_experience
    ])

    prompt = f"""Analyze this career trajectory as an expert career coach.

Work Experience ({total_years} years total):
{exp_text}

Achievements: {'; '.join(achievements) if achievements else 'Not provided'}

Return a JSON with these keys:
{{
  "progression_pattern": "strong_upward | steady_growth | lateral_movement | early_stage | declining",
  "career_velocity": "fast | average | steady | stalled",
  "insights": "2-3 sentence expert career analysis",
  "growth_highlights": ["key career milestones or transitions"],
  "risk_factors": ["any concerning patterns"]
}}"""

    result = await llm_client.chat_json(prompt=prompt, system=SYSTEM_PROMPT)
    return result
