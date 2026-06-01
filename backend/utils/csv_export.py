"""
CSV export for ranking results.
"""
import csv
import io
from typing import Dict, Any


def export_rankings_csv(ranking_result: Dict[str, Any]) -> str:
    """Generate CSV string from ranking result."""
    output = io.StringIO()
    writer = csv.writer(output)

    # Header
    writer.writerow([
        "Rank", "CandidateID", "Name", "Email",
        "Final Score", "Semantic Score", "Experience Score",
        "Career Score", "Behavioral Score", "Project Score",
        "Recommendation", "Strengths", "Weaknesses", "Skill Gaps",
        "Why Selected",
    ])

    for candidate in ranking_result.get("ranked_candidates", []):
        breakdown = candidate.get("score_breakdown", {})
        writer.writerow([
            candidate.get("rank", ""),
            candidate.get("candidate_id", ""),
            candidate.get("candidate_name", ""),
            candidate.get("email", ""),
            f"{candidate.get('final_score', 0):.1f}",
            f"{breakdown.get('semantic_score', 0):.1f}",
            f"{breakdown.get('experience_score', 0):.1f}",
            f"{breakdown.get('career_score', 0):.1f}",
            f"{breakdown.get('behavioral_score', 0):.1f}",
            f"{breakdown.get('project_score', 0):.1f}",
            candidate.get("recommendation", ""),
            " | ".join(candidate.get("strengths", [])),
            " | ".join(candidate.get("weaknesses", [])),
            " | ".join(candidate.get("skill_gaps", [])),
            candidate.get("why_selected", ""),
        ])

    return output.getvalue()
