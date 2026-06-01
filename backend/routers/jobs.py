from fastapi import APIRouter, HTTPException, status, UploadFile, File, Form
from typing import List, Optional
from models.schemas import JobCreate, JobOut
from models import store
import uuid
from datetime import datetime

router = APIRouter(prefix="/jobs", tags=["jobs"])


@router.post("/", response_model=JobOut)
async def create_job(job_in: JobCreate):
    job_id = str(uuid.uuid4())
    job = {
        "id": job_id,
        "title": job_in.title,
        "company": job_in.company,
        "description": job_in.description,
        "department": job_in.department,
        "location": job_in.location,
        "created_at": datetime.utcnow().isoformat(),
        "analysis": None,
    }
    store.insert("jobs", job_id, job)
    return job


@router.post("/upload", response_model=JobOut)
async def upload_job_description(
    title: str = Form(...),
    company: str = Form(""),
    department: str = Form(""),
    location: str = Form(""),
    file: UploadFile = File(None),
    description: str = Form(""),
):
    """Upload a job description as text or file."""
    jd_text = description

    if file and file.filename:
        content = await file.read()
        from services.resume_parser import parse_resume
        jd_text = parse_resume(file.filename, content)

    if not jd_text.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Job description is empty",
        )

    job_id = str(uuid.uuid4())
    job = {
        "id": job_id,
        "title": title,
        "company": company,
        "description": jd_text,
        "department": department,
        "location": location,
        "created_at": datetime.utcnow().isoformat(),
        "analysis": None,
    }
    store.insert("jobs", job_id, job)
    return job


@router.get("/", response_model=List[JobOut])
async def list_jobs():
    return store.find_all("jobs")


@router.get("/{job_id}", response_model=JobOut)
async def get_job(job_id: str):
    job = store.find_by_id("jobs", job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return job


@router.delete("/{job_id}")
async def delete_job(job_id: str):
    if not store.delete("jobs", job_id):
        raise HTTPException(status_code=404, detail="Job not found")
    return {"message": "Job deleted"}
