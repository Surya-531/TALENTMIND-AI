"""
Ranking orchestration service.
Runs all 5 agents in parallel/sequential order and compiles results.
"""
import asyncio
from typing import Dict, Any, List, Optional
from datetime import datetime
import uuid

from agents import (
    job_understanding_agent,
    candidate_understanding_agent,
    career_intelligence_agent,
    behavioral_signal_agent,
    candidate_ranking_agent,
)
from services.embedding_service import upsert_document
from models import store


async def rank_candidates(
    job_id: str,
    candidate_ids: Optional[List[str]] = None,
) -> Dict[str, Any]:
    """
    Full multi-agent ranking pipeline.

    1. Load job + candidates
    2. Run Job Understanding Agent
    3. For each candidate, run Agents 2-5 concurrently
    4. Sort by final_score
    5. Persist results
    """
    # ── Load job ───────────────────────────────────────────────────────────────
    job = store.find_by_id("jobs", job_id)
    if not job:
        raise ValueError(f"Job {job_id} not found")

    # ── Load candidates ────────────────────────────────────────────────────────
    if candidate_ids:
        candidates = [
            c for cid in candidate_ids
            if (c := store.find_by_id("candidates", cid)) is not None
        ]
    else:
        candidates = store.find_all("candidates")

    if not candidates:
        raise ValueError("No candidates found to rank")

    # ── Agent 1: Understand the job ────────────────────────────────────────────
    job_analysis = await job_understanding_agent.run(
        job_description=job["description"],
        job_title=job["title"],
    )

    # Store job analysis
    store.update("jobs", job_id, {"analysis": job_analysis})

    # Upsert JD embedding
    upsert_document(
        collection_name="jobs",
        doc_id=job_id,
        text=job["description"],
        metadata={"title": job["title"], "job_id": job_id},
    )

    # ── Agents 2-5: Evaluate each candidate ───────────────────────────────────
    tasks = [
        _evaluate_candidate(job_analysis, candidate)
        for candidate in candidates
    ]
    evaluated = await asyncio.gather(*tasks, return_exceptions=True)

    # Filter out errors, log them
    ranked_list = []
    for i, result in enumerate(evaluated):
        if isinstance(result, Exception):
            print(f"Error evaluating candidate {candidates[i].get('id', i)}: {result}")
            continue
        ranked_list.append(result)

    # ── Sort by final score ────────────────────────────────────────────────────
    ranked_list.sort(key=lambda x: x["final_score"], reverse=True)

    # Assign ranks
    for idx, item in enumerate(ranked_list):
        item["rank"] = idx + 1

    # ── Build result ───────────────────────────────────────────────────────────
    ranking_id = str(uuid.uuid4())
    ranking_result = {
        "id": ranking_id,
        "job_id": job_id,
        "job_title": job["title"],
        "ranked_candidates": ranked_list,
        "created_at": datetime.utcnow().isoformat(),
        "total_candidates": len(ranked_list),
    }

    store.insert("rankings", ranking_id, ranking_result)
    return ranking_result


async def _evaluate_candidate(
    job_analysis: Dict[str, Any],
    candidate: Dict[str, Any],
) -> Dict[str, Any]:
    """Run agents 2-5 for one candidate."""
    candidate_id = candidate["id"]

    # Upsert candidate embedding
    candidate_text = _build_candidate_text(candidate)
    upsert_document(
        collection_name="candidates",
        doc_id=candidate_id,
        text=candidate_text,
        metadata={"name": candidate.get("full_name", ""), "candidate_id": candidate_id},
    )

    # Agent 2: Understand candidate (needs LLM – run first)
    candidate_understanding = await candidate_understanding_agent.run(candidate)

    # Agents 3 & 4: Run in parallel (mostly rule-based, fast)
    career_task = career_intelligence_agent.run(candidate)
    behavioral_task = behavioral_signal_agent.run(candidate)
    career_scores, behavioral_scores = await asyncio.gather(career_task, behavioral_task)

    # Agent 5: Final ranking
    ranking = await candidate_ranking_agent.run(
        job_analysis=job_analysis,
        candidate_data=candidate,
        candidate_understanding=candidate_understanding,
        career_scores=career_scores,
        behavioral_scores=behavioral_scores,
    )

    return {
        "candidate_id": candidate_id,
        "candidate_name": candidate.get("full_name", "Unknown"),
        "email": candidate.get("email", ""),
        "rank": 0,  # filled in later
        **ranking,
    }


def _build_candidate_text(candidate: Dict[str, Any]) -> str:
    parts = []
    parts.extend(candidate.get("skills", []))
    parts.extend(candidate.get("certifications", []))
    for exp in candidate.get("work_experience", []):
        parts.append(f"{exp.get('role')} {exp.get('description', '')}")
    for proj in candidate.get("projects", []):
        parts.append(proj.get("description", ""))
        parts.extend(proj.get("technologies", []))
    if candidate.get("resume_text"):
        parts.append(candidate["resume_text"][:1500])
    return " ".join(parts)
