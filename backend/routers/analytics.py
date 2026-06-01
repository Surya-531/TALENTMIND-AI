from fastapi import APIRouter
from models import store
from collections import Counter

router = APIRouter(prefix="/analytics", tags=["analytics"])


@router.get("/")
async def get_analytics():
    candidates = store.find_all("candidates")
    jobs = store.find_all("jobs")
    rankings = store.find_all("rankings")

    total_candidates = len(candidates)
    total_jobs = len(jobs)
    total_rankings = len(rankings)

    # Average score across all rankings
    all_scores = []
    for ranking in rankings:
        for rc in ranking.get("ranked_candidates", []):
            all_scores.append(rc.get("final_score", 0))
    avg_score = round(sum(all_scores) / len(all_scores), 1) if all_scores else 0

    # Top skills in demand (from job descriptions)
    all_required_skills = []
    for job in jobs:
        if job.get("analysis"):
            all_required_skills.extend(job["analysis"].get("required_skills", []))
    skill_counter = Counter(s.lower() for s in all_required_skills)
    top_skills = [
        {"skill": skill, "count": count}
        for skill, count in skill_counter.most_common(10)
    ]

    # Score distribution
    distribution_buckets = {"90-100": 0, "75-89": 0, "60-74": 0, "45-59": 0, "0-44": 0}
    for score in all_scores:
        if score >= 90:
            distribution_buckets["90-100"] += 1
        elif score >= 75:
            distribution_buckets["75-89"] += 1
        elif score >= 60:
            distribution_buckets["60-74"] += 1
        elif score >= 45:
            distribution_buckets["45-59"] += 1
        else:
            distribution_buckets["0-44"] += 1

    score_distribution = [
        {"range": k, "count": v} for k, v in distribution_buckets.items()
    ]

    # Top candidates overall
    top_candidates = []
    for ranking in rankings:
        for rc in ranking.get("ranked_candidates", [])[:3]:
            top_candidates.append({
                "name": rc.get("candidate_name"),
                "score": rc.get("final_score"),
                "job_title": ranking.get("job_title"),
                "recommendation": rc.get("recommendation", ""),
            })
    top_candidates.sort(key=lambda x: x["score"], reverse=True)
    top_candidates = top_candidates[:5]

    return {
        "total_candidates": total_candidates,
        "total_jobs": total_jobs,
        "total_rankings": total_rankings,
        "avg_score": avg_score,
        "top_skills_demand": top_skills,
        "score_distribution": score_distribution,
        "top_candidates": top_candidates,
    }
