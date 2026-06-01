from fastapi import APIRouter, HTTPException, BackgroundTasks
from fastapi.responses import StreamingResponse
from typing import List, Optional
from models.schemas import RankRequest, RankingResult
from models import store
from services.ranking_service import rank_candidates
from utils.csv_export import export_rankings_csv
import io

router = APIRouter(prefix="/rankings", tags=["rankings"])


@router.post("/rank", response_model=RankingResult)
async def rank(request: RankRequest):
    """Run the full multi-agent ranking pipeline."""
    try:
        result = await rank_candidates(
            job_id=request.job_id,
            candidate_ids=request.candidate_ids,
        )
        return result
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Ranking failed: {str(e)}")


@router.get("/", response_model=List[dict])
async def list_rankings():
    """List all ranking results (summary)."""
    rankings = store.find_all("rankings")
    return [
        {
            "id": r["id"],
            "job_id": r["job_id"],
            "job_title": r["job_title"],
            "total_candidates": r["total_candidates"],
            "created_at": r["created_at"],
            "top_score": (
                r["ranked_candidates"][0]["final_score"]
                if r.get("ranked_candidates") else 0
            ),
        }
        for r in rankings
    ]


@router.get("/{ranking_id}", response_model=RankingResult)
async def get_ranking(ranking_id: str):
    """Get full ranking result by ID."""
    ranking = store.find_by_id("rankings", ranking_id)
    if not ranking:
        raise HTTPException(status_code=404, detail="Ranking not found")
    return ranking


@router.get("/{ranking_id}/export-csv")
async def export_csv(ranking_id: str):
    """Download ranking as CSV."""
    ranking = store.find_by_id("rankings", ranking_id)
    if not ranking:
        raise HTTPException(status_code=404, detail="Ranking not found")

    csv_content = export_rankings_csv(ranking)
    return StreamingResponse(
        io.StringIO(csv_content),
        media_type="text/csv",
        headers={
            "Content-Disposition": f"attachment; filename=ranked_candidates_{ranking_id[:8]}.csv"
        },
    )


@router.get("/by-job/{job_id}", response_model=List[dict])
async def get_rankings_by_job(job_id: str):
    """Get all rankings for a specific job."""
    all_rankings = store.find_all("rankings")
    return [r for r in all_rankings if r["job_id"] == job_id]


@router.delete("/{ranking_id}")
async def delete_ranking(ranking_id: str):
    if not store.delete("rankings", ranking_id):
        raise HTTPException(status_code=404, detail="Ranking not found")
    return {"message": "Ranking deleted"}
