'use client'
import { useState, useEffect } from 'react'
import { healthApi } from '@/lib/api'
import { Settings, CheckCircle, XCircle, RefreshCw, Brain, Database, Zap } from 'lucide-react'
import { cn } from '@/lib/utils'

export default function SettingsPage() {
  const [health, setHealth] = useState<any>(null)
  const [checking, setChecking] = useState(false)
  const [apiUrl] = useState(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000')

  async function checkHealth() {
    setChecking(true)
    try {
      const res = await healthApi.check()
      setHealth(res.data)
    } catch {
      setHealth(null)
    } finally { setChecking(false) }
  }

  useEffect(() => { checkHealth() }, [])

  const scoringWeights = [
    { label: 'Semantic Skill Match', weight: '40%', color: 'bg-violet-500', desc: 'Vector similarity between JD and candidate profile' },
    { label: 'Experience Match', weight: '20%', color: 'bg-blue-500', desc: 'Years of experience vs requirement' },
    { label: 'Career Growth', weight: '15%', color: 'bg-emerald-500', desc: 'Progression, stability, leadership trajectory' },
    { label: 'Behavioral Signals', weight: '15%', color: 'bg-amber-500', desc: 'GitHub, LeetCode, Kaggle, certifications' },
    { label: 'Project Quality', weight: '10%', color: 'bg-pink-500', desc: 'Complexity and relevance of projects' },
  ]

  const agents = [
    { name: 'Job Understanding Agent', desc: 'Extracts required skills, experience level, domain expertise, and leadership requirements from job descriptions.', icon: '📋' },
    { name: 'Candidate Understanding Agent', desc: 'Parses resumes and profiles to extract skills, seniority level, domain expertise, and project quality.', icon: '👤' },
    { name: 'Career Intelligence Agent', desc: 'Analyzes career progression patterns, promotion history, role stability, and leadership trajectory.', icon: '📈' },
    { name: 'Behavioral Signal Agent', desc: 'Scores GitHub activity, LeetCode problem-solving, Kaggle competitions, certifications, and OSS contributions.', icon: '⚡' },
    { name: 'Candidate Ranking Agent', desc: 'Combines all agent outputs with semantic similarity to produce weighted final scores and explainable recommendations.', icon: '🏆' },
  ]

  return (
    <div className="p-8 max-w-3xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="text-sm text-gray-500 mt-0.5">System configuration and status</p>
      </div>

      {/* System Status */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-gray-800">System Status</h2>
          <button onClick={checkHealth} disabled={checking}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-600 bg-gray-50 border border-gray-200 rounded-lg hover:bg-gray-100 transition-colors">
            <RefreshCw className={cn("w-3.5 h-3.5", checking && "animate-spin")} /> Refresh
          </button>
        </div>
        <div className="space-y-3">
          {[
            { label: 'Backend API', value: apiUrl, ok: !!health },
            { label: 'AI Model', value: 'anthropic/claude-3-haiku (via OpenRouter)', ok: !!health },
            { label: 'Embedding Model', value: 'all-MiniLM-L6-v2 (HuggingFace)', ok: !!health },
            { label: 'Vector Store', value: 'ChromaDB (persistent)', ok: !!health },
          ].map(({ label, value, ok }) => (
            <div key={label} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
              <div>
                <p className="text-sm font-medium text-gray-700">{label}</p>
                <p className="text-xs text-gray-400 mt-0.5">{value}</p>
              </div>
              {health === null ? (
                <XCircle className="w-5 h-5 text-red-400" />
              ) : (
                <CheckCircle className="w-5 h-5 text-emerald-500" />
              )}
            </div>
          ))}
        </div>
        {health && (
          <div className="mt-3 flex gap-4 text-sm text-gray-500">
            <span>Candidates: <strong className="text-gray-700">{health.candidates}</strong></span>
            <span>Jobs: <strong className="text-gray-700">{health.jobs}</strong></span>
            <span>Rankings: <strong className="text-gray-700">{health.rankings}</strong></span>
          </div>
        )}
      </div>

      {/* Scoring Formula */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm mb-6">
        <h2 className="font-semibold text-gray-800 mb-1">Scoring Formula</h2>
        <p className="text-xs text-gray-500 mb-4">Weighted scoring engine used to rank candidates</p>
        <div className="space-y-3">
          {scoringWeights.map(({ label, weight, color, desc }) => (
            <div key={label} className="flex items-center gap-3">
              <div className={cn("w-2.5 h-2.5 rounded-full flex-shrink-0", color)} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-700">{label}</span>
                  <span className="text-sm font-bold text-gray-900">{weight}</span>
                </div>
                <p className="text-xs text-gray-400 mt-0.5">{desc}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4 p-3 bg-gray-50 rounded-xl">
          <code className="text-xs text-gray-600 font-mono">
            final_score = 0.40×semantic + 0.20×experience + 0.15×career + 0.15×behavioral + 0.10×projects
          </code>
        </div>
      </div>

      {/* Agents */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
        <h2 className="font-semibold text-gray-800 mb-4">Multi-Agent Architecture</h2>
        <div className="space-y-3">
          {agents.map(({ name, desc, icon }) => (
            <div key={name} className="flex gap-3 p-3 bg-gray-50 rounded-xl">
              <span className="text-xl flex-shrink-0">{icon}</span>
              <div>
                <p className="text-sm font-semibold text-gray-800">{name}</p>
                <p className="text-xs text-gray-500 mt-0.5">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
