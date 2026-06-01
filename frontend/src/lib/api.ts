import axios from 'axios'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

export const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
})

// Request interceptor – attach JWT
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('tm_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
  }
  return config
})

// ── Types ─────────────────────────────────────────────────────────────────────

export interface Job {
  id: string
  title: string
  company: string
  description: string
  department: string
  location: string
  created_at: string
  analysis?: JobAnalysis
}

export interface JobAnalysis {
  required_skills: string[]
  preferred_skills: string[]
  experience_required: string
  leadership_level: string
  communication_level: string
  domain_expertise: string[]
  key_responsibilities: string[]
  ideal_candidate_summary: string
}

export interface WorkExperience {
  company: string
  role: string
  start_date: string
  end_date: string
  description: string
}

export interface Project {
  name: string
  description: string
  technologies: string[]
  url?: string
}

export interface Candidate {
  id: string
  full_name: string
  email: string
  phone: string
  location: string
  linkedin_url: string
  github_url: string
  skills: string[]
  certifications: string[]
  education: string
  total_experience_years: number
  work_experience: WorkExperience[]
  projects: Project[]
  achievements: string[]
  github_repos: number
  github_commits_approx: number
  leetcode_problems_solved: number
  created_at: string
}

export interface ScoreBreakdown {
  semantic_score: number
  experience_score: number
  career_score: number
  behavioral_score: number
  project_score: number
  final_score: number
}

export interface RankedCandidate {
  rank: number
  candidate_id: string
  candidate_name: string
  email: string
  final_score: number
  score_breakdown: ScoreBreakdown
  strengths: string[]
  weaknesses: string[]
  skill_gaps: string[]
  recommendation: string
  career_insights: string
  why_selected: string
}

export interface RankingResult {
  id: string
  job_id: string
  job_title: string
  ranked_candidates: RankedCandidate[]
  created_at: string
  total_candidates: number
}

export interface Analytics {
  total_candidates: number
  total_jobs: number
  total_rankings: number
  avg_score: number
  top_skills_demand: { skill: string; count: number }[]
  score_distribution: { range: string; count: number }[]
  top_candidates: { name: string; score: number; job_title: string; recommendation: string }[]
}

// ── API calls ─────────────────────────────────────────────────────────────────

// Jobs
export const jobsApi = {
  create: (data: Partial<Job>) => api.post<Job>('/jobs/', data),
  upload: (formData: FormData) =>
    api.post<Job>('/jobs/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  list: () => api.get<Job[]>('/jobs/'),
  get: (id: string) => api.get<Job>(`/jobs/${id}`),
  delete: (id: string) => api.delete(`/jobs/${id}`),
}

// Candidates
export const candidatesApi = {
  create: (data: Partial<Candidate>) => api.post<Candidate>('/candidates/', data),
  uploadResume: (formData: FormData) =>
    api.post<Candidate>('/candidates/upload-resume', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  bulkUpload: (formData: FormData) =>
    api.post('/candidates/bulk-upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  list: () => api.get<Candidate[]>('/candidates/'),
  get: (id: string) => api.get<Candidate>(`/candidates/${id}`),
  delete: (id: string) => api.delete(`/candidates/${id}`),
}

// Rankings
export const rankingsApi = {
  rank: (jobId: string, candidateIds?: string[]) =>
    api.post<RankingResult>('/rankings/rank', {
      job_id: jobId,
      candidate_ids: candidateIds || null,
    }),
  list: () => api.get<{ id: string; job_title: string; total_candidates: number; top_score: number; created_at: string }[]>('/rankings/'),
  get: (id: string) => api.get<RankingResult>(`/rankings/${id}`),
  getByJob: (jobId: string) => api.get(`/rankings/by-job/${jobId}`),
  exportCsv: (id: string) =>
    api.get(`/rankings/${id}/export-csv`, { responseType: 'blob' }),
  delete: (id: string) => api.delete(`/rankings/${id}`),
}

// Analytics
export const analyticsApi = {
  get: () => api.get<Analytics>('/analytics/'),
}

// Health
export const healthApi = {
  check: () => api.get('/health'),
}
