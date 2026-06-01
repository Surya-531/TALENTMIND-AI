# 🧠 TalentMind AI

> **Explainable Multi-Agent AI Recruiter — Intelligent Candidate Discovery**
>
> *Ranks candidates intelligently, far beyond keyword matching.*

---

## 🏆 Hackathon: Data & AI Challenge – Intelligent Candidate Discovery

TalentMind AI is a production-grade AI recruiting platform that uses **5 specialized AI agents** to deeply understand both job descriptions and candidate profiles, then produces **explainable, weighted rankings** every recruiter can trust.

---

## ✨ Features

| Feature | Description |
|---|---|
| 🤖 **5 AI Agents** | Job Understanding, Candidate Understanding, Career Intelligence, Behavioral Signal, Ranking |
| 🔍 **Semantic Search** | Vector similarity with `all-MiniLM-L6-v2` + ChromaDB |
| 📊 **Weighted Scoring** | 40% semantic · 20% experience · 15% career · 15% behavioral · 10% projects |
| 💡 **Explainable AI** | Strengths, weaknesses, skill gaps, career insights per candidate |
| 📄 **Resume Parsing** | Upload PDF / DOCX — AI auto-extracts all structured data |
| 📋 **CSV Export** | Download `ranked_candidates.csv` instantly |
| 📈 **Analytics** | Score distribution, top skills in demand, top candidates |
| ⚡ **Fast** | Agents 3 & 4 run rule-based in parallel for speed |

---

## 🏗️ Architecture

```
                    ┌─────────────────────────────────────────┐
                    │           Next.js Frontend               │
                    │  Dashboard · Jobs · Candidates · Ranks   │
                    └──────────────────┬──────────────────────┘
                                       │ REST API
                    ┌──────────────────▼──────────────────────┐
                    │          FastAPI Backend                  │
                    │                                          │
                    │  ┌─────────────────────────────────┐    │
                    │  │     Job Understanding Agent       │    │
                    │  │   (extracts JD requirements)     │    │
                    │  └──────────────┬──────────────────┘    │
                    │                 │ "Ideal Candidate        │
                    │                 │  Blueprint"             │
                    │  ┌──────────────▼──────────────────┐    │
                    │  │  Candidate Understanding Agent   │    │
                    │  │  (parses resume + profile)       │    │
                    │  └───────────┬──────────┬───────────┘    │
                    │              │          │                 │
                    │  ┌───────────▼──┐ ┌────▼──────────────┐ │
                    │  │Career Intel  │ │ Behavioral Signal  │ │
                    │  │Agent (growth,│ │ Agent (GitHub,     │ │
                    │  │stability,    │ │ LeetCode, Kaggle,  │ │
                    │  │leadership)   │ │ certifications)    │ │
                    │  └───────────┬──┘ └────┬──────────────┘ │
                    │              │          │                 │
                    │  ┌───────────▼──────────▼───────────┐   │
                    │  │      Candidate Ranking Agent      │   │
                    │  │  (weighted score + explanation)   │   │
                    │  └──────────────────────────────────┘   │
                    │                                          │
                    │  ┌──────────────┐  ┌──────────────────┐ │
                    │  │  ChromaDB    │  │  In-Memory Store  │ │
                    │  │  (vectors)   │  │  (candidates, JDs)│ │
                    │  └──────────────┘  └──────────────────┘ │
                    └──────────────────────────────────────────┘
```

---

## 🚀 Quick Start

### Prerequisites

- Python 3.10+
- Node.js 18+
- An [OpenRouter](https://openrouter.ai) API key (free tier works)

### 1. Clone & Setup

```bash
git clone <repo-url>
cd talentmind-ai
```

### 2. Configure Environment

```bash
cp backend/.env.example backend/.env
# Edit backend/.env and set:
# OPENROUTER_API_KEY=your_actual_key_here
```

### 3. Start Everything

```bash
chmod +x start.sh
./start.sh
```

Or start separately:

```bash
# Terminal 1 – Backend
cd backend
chmod +x start.sh
./start.sh

# Terminal 2 – Frontend
cd frontend
chmod +x start.sh
./start.sh
```

### 4. Open the App

- **Dashboard**: http://localhost:3000
- **API Docs**: http://localhost:8000/docs

---

## 📖 Usage Guide

### Step 1 – Post a Job
1. Click **Jobs** in the sidebar
2. Click **Post a Job**
3. Enter job title and paste the full job description
4. The AI automatically parses requirements

### Step 2 – Add Candidates
Two options:

**Option A – Upload Resume (AI-powered)**
1. Click **Candidates → Upload Resume**
2. Fill basic info (name, email, GitHub stats)
3. Upload PDF or DOCX resume
4. AI extracts skills, work history, and projects

**Option B – Manual Form**
1. Click **Candidates → Add Candidate**
2. Fill complete profile including work history, projects, GitHub stats

### Step 3 – Run Ranking
1. Click **Rankings** in sidebar
2. Click the job you want to rank against
3. All 5 agents run automatically (takes ~10–30 seconds)
4. View the explainable ranked shortlist

### Step 4 – Export Results
- Click **CSV** to download `ranked_candidates.csv`
- Share with hiring team immediately

---

## 🤖 Scoring Formula

```
final_score =
  (0.40 × semantic_score)     # Vector similarity JD ↔ candidate
+ (0.20 × experience_score)   # Years experience vs requirement
+ (0.15 × career_score)       # Growth + stability + leadership
+ (0.15 × behavioral_score)   # GitHub + LeetCode + Kaggle + certs
+ (0.10 × project_score)      # Project quality and relevance
```

### Agent Details

| Agent | Input | Output |
|---|---|---|
| **Job Understanding** | Job description text | required_skills, experience_min, leadership_level, domain_expertise |
| **Candidate Understanding** | Resume + profile | extracted_skills, seniority_level, primary_domain, profile_summary |
| **Career Intelligence** | Work experience history | career_growth_score, stability_score, leadership_score, progression_pattern |
| **Behavioral Signal** | GitHub/LeetCode/Kaggle/certs | github_score, learning_score, innovation_score |
| **Candidate Ranking** | All above outputs | final_score, strengths, weaknesses, skill_gaps, recommendation |

---

## 🗂️ Project Structure

```
talentmind-ai/
├── backend/
│   ├── main.py                    # FastAPI app
│   ├── config.py                  # Settings (env vars)
│   ├── requirements.txt
│   ├── start.sh
│   ├── pytest.ini
│   ├── agents/
│   │   ├── job_understanding_agent.py
│   │   ├── candidate_understanding_agent.py
│   │   ├── career_intelligence_agent.py
│   │   ├── behavioral_signal_agent.py
│   │   └── candidate_ranking_agent.py
│   ├── routers/
│   │   ├── auth.py
│   │   ├── jobs.py
│   │   ├── candidates.py
│   │   ├── rankings.py
│   │   └── analytics.py
│   ├── services/
│   │   ├── llm_client.py          # OpenRouter API client
│   │   ├── embedding_service.py   # sentence-transformers + ChromaDB
│   │   ├── resume_parser.py       # PDF/DOCX parsing
│   │   └── ranking_service.py     # Orchestrates all agents
│   ├── models/
│   │   ├── schemas.py             # Pydantic models
│   │   └── store.py               # In-memory data store
│   ├── utils/
│   │   ├── auth.py                # JWT utilities
│   │   └── csv_export.py          # CSV generation
│   └── tests/
│       └── test_api.py
│
├── frontend/
│   ├── package.json
│   ├── next.config.js
│   ├── tailwind.config.ts
│   ├── start.sh
│   └── src/
│       ├── app/
│       │   ├── layout.tsx
│       │   ├── page.tsx           # Redirects to /dashboard
│       │   ├── dashboard/
│       │   ├── candidates/
│       │   ├── jobs/
│       │   ├── rankings/
│       │   │   └── [id]/          # Ranking detail page
│       │   ├── analytics/
│       │   └── settings/
│       └── lib/
│           ├── api.ts             # Axios API client
│           └── utils.ts
│
├── .github/
│   └── workflows/ci.yml
├── start.sh                       # Starts both servers
└── README.md
```

---

## 🔌 API Reference

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | System health check |
| `POST` | `/jobs/` | Create job from JSON |
| `POST` | `/jobs/upload` | Upload JD as file |
| `GET` | `/jobs/` | List all jobs |
| `POST` | `/candidates/` | Create candidate (manual form) |
| `POST` | `/candidates/upload-resume` | Upload resume + profile |
| `POST` | `/candidates/bulk-upload` | Bulk upload multiple resumes |
| `GET` | `/candidates/` | List all candidates |
| `POST` | `/rankings/rank` | Run multi-agent ranking |
| `GET` | `/rankings/` | List all ranking results |
| `GET` | `/rankings/{id}` | Get full ranking detail |
| `GET` | `/rankings/{id}/export-csv` | Download results as CSV |
| `GET` | `/analytics/` | Get platform analytics |

Full interactive docs: http://localhost:8000/docs

---

## 🧪 Running Tests

```bash
cd backend
source .venv/bin/activate
pytest tests/ -v
```

---

## 📦 Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | Next.js 15, TypeScript, Tailwind CSS, Recharts |
| **Backend** | FastAPI, Python 3.12 |
| **AI / LLM** | OpenRouter API (`anthropic/claude-3-haiku`) |
| **Embeddings** | `sentence-transformers/all-MiniLM-L6-v2` |
| **Vector DB** | ChromaDB (persistent) |
| **Auth** | JWT (python-jose + passlib) |
| **Resume Parsing** | pypdf + python-docx |
| **CI/CD** | GitHub Actions |

---

## 🎯 What Makes This Different

Most teams will build: `JD → embedding → cosine similarity → ranked list`

**TalentMind AI goes further:**

1. **Deep Job Understanding** — AI extracts nuanced requirements, not just keywords
2. **Career Trajectory Analysis** — Promotions, stability, velocity, leadership growth
3. **Behavioral Signals** — GitHub activity, competitive programming, learning certifications
4. **Semantic Vector Search** — ChromaDB-backed similarity, not string matching
5. **Explainable AI** — Every ranking includes *why*, strengths, weaknesses, and skill gaps
6. **Parallel Agents** — Agents 3 & 4 run concurrently for speed

---

## 📊 Example Output

```
Rank #1  Alice Smith                  Score: 91.2  ✅ STRONG_YES
─────────────────────────────────────────────────────────────
Why: Exceptional ML background with proven MLOps expertise and strong
     career progression from Junior to Lead in 6 years.

Strengths:
  ✓ 90% semantic match with JD requirements
  ✓ Active GitHub: 40 repos, 800+ commits
  ✓ AWS + MLOps certified
  ✓ Strong upward career trajectory (Junior → Lead)

Weaknesses:
  ✗ Limited distributed systems experience

Skill Gaps: Kubernetes, Spark

Score Breakdown:
  Semantic: 90.0  Experience: 92.0  Career: 88.0
  Behavioral: 85.0  Projects: 95.0
```

---

*Built for the Data & AI Challenge – Intelligent Candidate Discovery Hackathon*
