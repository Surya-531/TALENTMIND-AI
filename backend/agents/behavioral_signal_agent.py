"""
Agent 4 – Behavioral Signal Agent
Analyzes GitHub, Kaggle, LeetCode, certifications, and open-source activity.
This agent uses rule-based scoring from profile data fields.
"""
from typing import Dict, Any, List
from services.llm_client import llm_client

SYSTEM_PROMPT = """You are an expert in evaluating developer activity signals,
open-source contributions, and continuous learning patterns.
Your job is to assess a candidate's proactiveness and passion beyond their resume."""


async def run(candidate_data: Dict[str, Any]) -> Dict[str, Any]:
    """
    Analyze behavioral signals and return activity scores.

    Returns:
        {
            github_score, learning_score, innovation_score,
            consistency_score, overall_behavioral_score,
            signal_summary, highlights
        }
    """
    # Rule-based scoring from structured fields
    scores = _compute_behavioral_scores(candidate_data)

    # LLM enrichment for context
    try:
        enrichment = await _get_llm_signals(candidate_data, scores)
        scores.update(enrichment)
    except Exception:
        pass

    return scores


def _compute_behavioral_scores(data: Dict[str, Any]) -> Dict[str, Any]:
    """Compute behavioral scores from profile data."""

    # ── GitHub Score ───────────────────────────────────────────────────────────
    repos = data.get("github_repos", 0)
    commits = data.get("github_commits_approx", 0)
    oss = data.get("open_source_contributions", 0)
    has_github = bool(data.get("github_url", ""))

    github_score = 0
    if has_github:
        github_score += 20  # Base for having a GitHub
        github_score += min(repos * 3, 30)        # Up to 30 pts for repos
        github_score += min(commits * 0.05, 25)   # Up to 25 pts for commits
        github_score += min(oss * 5, 25)           # Up to 25 pts for OSS
    github_score = min(int(github_score), 100)

    # ── Learning Score ─────────────────────────────────────────────────────────
    certs = len(data.get("certifications", []))
    leetcode = data.get("leetcode_problems_solved", 0)
    kaggle = data.get("kaggle_competitions", 0)

    learning_score = 0
    learning_score += min(certs * 15, 40)           # Up to 40 pts for certs
    learning_score += min(leetcode * 0.1, 30)       # Up to 30 pts for LeetCode
    learning_score += min(kaggle * 8, 30)            # Up to 30 pts for Kaggle
    # Bonus for LinkedIn/Portfolio presence
    if data.get("linkedin_url"):
        learning_score += 5
    if data.get("portfolio_url"):
        learning_score += 5
    learning_score = min(int(learning_score), 100)

    # ── Innovation Score ───────────────────────────────────────────────────────
    projects = data.get("projects", [])
    achievements = data.get("achievements", [])

    innovation_score = 0
    innovation_score += min(len(projects) * 10, 40)      # Up to 40 pts for projects
    innovation_score += min(len(achievements) * 8, 30)    # Up to 30 pts achievements
    innovation_score += min(oss * 3, 20)                  # OSS also signals innovation
    if kaggle > 0:
        innovation_score += 10
    innovation_score = min(int(innovation_score), 100)

    # ── Consistency Score ──────────────────────────────────────────────────────
    signals_present = sum([
        bool(data.get("github_url")),
        bool(data.get("linkedin_url")),
        bool(data.get("portfolio_url")),
        bool(data.get("kaggle_url")),
        bool(data.get("leetcode_url")),
        certs > 0,
        len(projects) > 0,
        len(achievements) > 0,
    ])
    consistency_score = min(signals_present * 12, 100)

    # ── Overall Behavioral Score ───────────────────────────────────────────────
    overall = int(
        0.30 * github_score +
        0.30 * learning_score +
        0.25 * innovation_score +
        0.15 * consistency_score
    )

    # ── Highlights ─────────────────────────────────────────────────────────────
    highlights = []
    if github_score >= 70:
        highlights.append(f"Active GitHub: {repos} repos, {commits} commits")
    if certs >= 3:
        highlights.append(f"{certs} professional certifications")
    if leetcode >= 100:
        highlights.append(f"Solved {leetcode} LeetCode problems")
    if kaggle > 0:
        highlights.append(f"Participated in {kaggle} Kaggle competitions")
    if oss >= 3:
        highlights.append(f"{oss} open-source contributions")
    if data.get("portfolio_url"):
        highlights.append("Has personal portfolio/website")

    return {
        "github_score": github_score,
        "learning_score": learning_score,
        "innovation_score": innovation_score,
        "consistency_score": consistency_score,
        "overall_behavioral_score": overall,
        "highlights": highlights,
        "signal_summary": f"{signals_present}/8 behavioral signals detected",
    }


async def _get_llm_signals(
    data: Dict[str, Any], scores: Dict[str, Any]
) -> Dict[str, Any]:
    """LLM enrichment for behavioral signal interpretation."""
    prompt = f"""Evaluate these developer behavioral signals:

GitHub: {data.get('github_repos', 0)} repos, {data.get('github_commits_approx', 0)} commits
Open Source Contributions: {data.get('open_source_contributions', 0)}
LeetCode Problems: {data.get('leetcode_problems_solved', 0)}
Kaggle Competitions: {data.get('kaggle_competitions', 0)}
Certifications: {', '.join(data.get('certifications', [])) or 'None'}
Projects: {len(data.get('projects', []))} projects
Achievements: {'; '.join(data.get('achievements', [])) or 'None'}

Computed scores:
- GitHub Score: {scores['github_score']}/100
- Learning Score: {scores['learning_score']}/100
- Innovation Score: {scores['innovation_score']}/100

Return JSON:
{{
  "behavioral_assessment": "2 sentence expert assessment",
  "standout_signals": ["top 2-3 things that stand out"],
  "improvement_areas": ["areas with low signal"]
}}"""

    return await llm_client.chat_json(prompt=prompt, system=SYSTEM_PROMPT)
