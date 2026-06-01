"""
TalentMind AI – FastAPI Backend
Multi-agent AI recruiter for intelligent candidate ranking.
"""
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from config import settings
from routers import (
    auth_router,
    jobs_router,
    candidates_router,
    rankings_router,
    analytics_router,
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: ensure directories exist
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    os.makedirs(settings.JD_DIR, exist_ok=True)
    os.makedirs(settings.CHROMA_PERSIST_DIR, exist_ok=True)
    print("✅ TalentMind AI backend started")
    print(f"   Model: {settings.OPENROUTER_MODEL}")
    print(f"   Docs:  http://localhost:8000/docs")
    yield
    print("👋 TalentMind AI backend stopped")


app = FastAPI(
    title="TalentMind AI",
    description="Explainable Multi-Agent AI Recruiter – Intelligent Candidate Discovery",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS – allow Next.js frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list + ["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers
app.include_router(auth_router)
app.include_router(jobs_router)
app.include_router(candidates_router)
app.include_router(rankings_router)
app.include_router(analytics_router)


@app.get("/", tags=["health"])
async def root():
    return {
        "app": "TalentMind AI",
        "version": "1.0.0",
        "status": "running",
        "docs": "/docs",
    }


@app.get("/health", tags=["health"])
async def health():
    from models import store
    return {
        "status": "healthy",
        "candidates": store.count("candidates"),
        "jobs": store.count("jobs"),
        "rankings": store.count("rankings"),
    }
