'use client'
import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { rankingsApi, type RankingResult, type RankedCandidate } from '@/lib/api'
import { cn, getScoreColor, getScoreBg, getRecommendationColor, formatDate, downloadBlob } from '@/lib/utils'
import {
  Trophy, Download, ArrowLeft, ChevronDown, ChevronUp,
  Loader2, Star, AlertCircle, TrendingUp, Brain,
  Github, Code2, Award, Target, BarChart2
} from 'lucide-react'
import Link from 'next/link'

export default function RankingDetailPage() {
  const { id } = useParams<{ id: string }>()
  const [result, setResult] = useState<RankingResult | null>(null)
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState<string | null>(null)

  useEffect(() => {
    rankingsApi.get(id).then(r => setResult(r.data)).finally(() => setLoading(false))
  }, [id])

  async function exportCsv() {
    if (!result) return
    const res = await rankingsApi.exportCsv(id)
    downloadBlob(res.data, `ranked_candidates_${result.job_title.replace(/\s+/g, '_')}.csv`)
  }

  if (loading) return (
    <div className="flex items-center justify-center h-full">
      <div className="text-center">
        <Loader2 className="w-8 h-8 animate-spin text-violet-500 mx-auto mb-3" />
        <p className="text-sm text-gray-500">Loading ranking results…</p>
      </div>
    </div>
  )

  if (!result) return (
    <div className="p-8 text-center">
      <p className="text-gray-500">Ranking not found.</p>
      <Link href="/rankings" className="text-violet-600 text-sm mt-2 inline-block">← Back to Rankings</Link>
    </div>
  )

  const top3 = result.ranked_candidates.slice(0, 3)
  const rest = result.ranked_candidates.slice(3)

  return (
    <div className="p-8">
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <Link href="/rankings" className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 mb-2 transition-colors">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Rankings
          </Link>
          <h1 className="text-2xl font-bold text-gray-900">{result.job_title}</h1>
          <p className="text-sm text-gray-500 mt-1">
            {result.total_candidates} candidates ranked · {formatDate(result.created_at)}
          </p>
        </div>
        <button onClick={exportCsv}
          className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors shadow-sm">
          <Download className="w-4 h-4" /> Export CSV
        </button>
      </div>

      {/* Top 3 Podium */}
      {top3.length > 0 && (
        <div className="grid grid-cols-3 gap-4 mb-6">
          {top3.map((c, i) => (
            <PodiumCard key={c.candidate_id} candidate={c} rank={i + 1} />
          ))}
        </div>
      )}

      {/* Full Ranking Table */}
      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
          <h2 className="font-semibold text-gray-800">Full Ranking</h2>
          <span className="text-xs text-gray-400 bg-gray-100 px-2 py-1 rounded-full">
            {result.total_candidates} candidates
          </span>
        </div>

        <div className="divide-y divide-gray-50">
          {result.ranked_candidates.map(c => (
            <CandidateRow
              key={c.candidate_id}
              candidate={c}
              isExpanded={expanded === c.candidate_id}
              onToggle={() => setExpanded(expanded === c.candidate_id ? null : c.candidate_id)}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

// ── Podium card for top 3 ─────────────────────────────────────────────────────
function PodiumCard({ candidate: c, rank }: { candidate: RankedCandidate; rank: number }) {
  const medals = ['🥇', '🥈', '🥉']
  const borders = ['border-amber-200 bg-gradient-to-b from-amber-50 to-white', 'border-gray-200 bg-white', 'border-orange-100 bg-white']
  const rings = ['ring-2 ring-amber-400 ring-offset-2', '', '']

  return (
    <div className={cn("rounded-2xl border p-5 shadow-sm", borders[rank - 1], rings[rank - 1])}>
      <div className="flex items-center gap-2 mb-3">
        <span className="text-xl">{medals[rank - 1]}</span>
        <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Rank #{rank}</span>
      </div>
      <div className="flex items-center gap-3 mb-3">
        <div className="w-9 h-9 rounded-full bg-violet-100 flex items-center justify-center flex-shrink-0">
          <span className="text-sm font-bold text-violet-700">{c.candidate_name[0]}</span>
        </div>
        <div className="min-w-0">
          <p className="font-semibold text-gray-900 text-sm truncate">{c.candidate_name}</p>
          <p className="text-xs text-gray-500 truncate">{c.email}</p>
        </div>
      </div>
      <div className={cn("text-3xl font-bold mb-2", getScoreColor(c.final_score))}>
        {c.final_score.toFixed(1)}
        <span className="text-sm font-normal text-gray-400 ml-1">/100</span>
      </div>
      <span className={cn("text-xs px-2 py-1 rounded-full font-medium", getRecommendationColor(c.recommendation))}>
        {c.recommendation.split('–')[0].trim()}
      </span>
      <p className="text-xs text-gray-500 mt-3 line-clamp-2">{c.why_selected}</p>
    </div>
  )
}

// ── Expandable candidate row ──────────────────────────────────────────────────
function CandidateRow({ candidate: c, isExpanded, onToggle }: {
  candidate: RankedCandidate
  isExpanded: boolean
  onToggle: () => void
}) {
  const sb = c.score_breakdown

  return (
    <div className={cn("transition-colors", isExpanded ? "bg-violet-50/30" : "hover:bg-gray-50/50")}>
      {/* Summary row */}
      <button onClick={onToggle} className="w-full text-left">
        <div className="flex items-center gap-4 px-5 py-4">
          {/* Rank */}
          <div className={cn(
            "w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-sm font-bold",
            c.rank <= 3 ? "bg-amber-100 text-amber-700" : "bg-gray-100 text-gray-600"
          )}>
            {c.rank}
          </div>

          {/* Name / email */}
          <div className="w-48 min-w-0">
            <p className="text-sm font-semibold text-gray-900 truncate">{c.candidate_name}</p>
            <p className="text-xs text-gray-500 truncate">{c.email}</p>
          </div>

          {/* Final score */}
          <div className={cn("text-xl font-bold w-16 flex-shrink-0", getScoreColor(c.final_score))}>
            {c.final_score.toFixed(1)}
          </div>

          {/* Score bars */}
          <div className="flex-1 hidden lg:block">
            <div className="flex gap-2">
              {[
                { label: 'Semantic', val: sb.semantic_score, color: 'bg-violet-400' },
                { label: 'Experience', val: sb.experience_score, color: 'bg-blue-400' },
                { label: 'Career', val: sb.career_score, color: 'bg-emerald-400' },
                { label: 'Behavioral', val: sb.behavioral_score, color: 'bg-amber-400' },
                { label: 'Projects', val: sb.project_score, color: 'bg-pink-400' },
              ].map(({ label, val, color }) => (
                <div key={label} className="flex-1">
                  <div className="flex justify-between mb-0.5">
                    <span className="text-xs text-gray-400">{label}</span>
                    <span className="text-xs font-medium text-gray-600">{val.toFixed(0)}</span>
                  </div>
                  <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <div className={cn("h-full rounded-full transition-all", color)}
                      style={{ width: `${val}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Recommendation */}
          <span className={cn("text-xs px-2.5 py-1 rounded-full font-medium flex-shrink-0",
            getRecommendationColor(c.recommendation))}>
            {c.recommendation.split('–')[0].trim()}
          </span>

          <div className="ml-2 flex-shrink-0">
            {isExpanded
              ? <ChevronUp className="w-4 h-4 text-gray-400" />
              : <ChevronDown className="w-4 h-4 text-gray-400" />
            }
          </div>
        </div>
      </button>

      {/* Expanded detail */}
      {isExpanded && (
        <div className="px-5 pb-5 pt-1">
          <div className="border-t border-violet-100 pt-4">
            <div className="grid grid-cols-3 gap-4 mb-4">
              {/* Why selected */}
              <div className="col-span-3 p-4 bg-violet-50 rounded-xl border border-violet-100">
                <div className="flex items-center gap-2 mb-2">
                  <Brain className="w-4 h-4 text-violet-600" />
                  <span className="text-xs font-semibold text-violet-800 uppercase tracking-wider">AI Assessment</span>
                </div>
                <p className="text-sm text-violet-900">{c.why_selected}</p>
              </div>

              {/* Strengths */}
              <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-100">
                <div className="flex items-center gap-2 mb-2">
                  <Star className="w-4 h-4 text-emerald-600" />
                  <span className="text-xs font-semibold text-emerald-800 uppercase tracking-wider">Strengths</span>
                </div>
                <ul className="space-y-1">
                  {c.strengths.map((s, i) => (
                    <li key={i} className="text-sm text-emerald-800 flex items-start gap-1.5">
                      <span className="text-emerald-500 mt-0.5">✓</span> {s}
                    </li>
                  ))}
                  {c.strengths.length === 0 && <li className="text-xs text-gray-400">None listed</li>}
                </ul>
              </div>

              {/* Weaknesses */}
              <div className="p-4 bg-red-50 rounded-xl border border-red-100">
                <div className="flex items-center gap-2 mb-2">
                  <AlertCircle className="w-4 h-4 text-red-500" />
                  <span className="text-xs font-semibold text-red-700 uppercase tracking-wider">Weaknesses</span>
                </div>
                <ul className="space-y-1">
                  {c.weaknesses.map((w, i) => (
                    <li key={i} className="text-sm text-red-800 flex items-start gap-1.5">
                      <span className="text-red-400 mt-0.5">✗</span> {w}
                    </li>
                  ))}
                  {c.weaknesses.length === 0 && <li className="text-xs text-gray-400">None identified</li>}
                </ul>
              </div>

              {/* Skill Gaps */}
              <div className="p-4 bg-amber-50 rounded-xl border border-amber-100">
                <div className="flex items-center gap-2 mb-2">
                  <Target className="w-4 h-4 text-amber-600" />
                  <span className="text-xs font-semibold text-amber-800 uppercase tracking-wider">Skill Gaps</span>
                </div>
                {c.skill_gaps.length === 0 ? (
                  <p className="text-xs text-emerald-600 font-medium">✓ No critical gaps</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {c.skill_gaps.map((g, i) => (
                      <span key={i} className="px-2 py-0.5 text-xs bg-amber-100 text-amber-800 rounded-md">{g}</span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Score breakdown detail */}
            <div className="p-4 bg-gray-50 rounded-xl border border-gray-100">
              <div className="flex items-center gap-2 mb-3">
                <BarChart2 className="w-4 h-4 text-gray-600" />
                <span className="text-xs font-semibold text-gray-700 uppercase tracking-wider">Score Breakdown</span>
              </div>
              <div className="grid grid-cols-5 gap-3">
                {[
                  { label: 'Semantic Match', val: sb.semantic_score, weight: '40%', color: 'bg-violet-500' },
                  { label: 'Experience', val: sb.experience_score, weight: '20%', color: 'bg-blue-500' },
                  { label: 'Career Growth', val: sb.career_score, weight: '15%', color: 'bg-emerald-500' },
                  { label: 'Behavioral', val: sb.behavioral_score, weight: '15%', color: 'bg-amber-500' },
                  { label: 'Projects', val: sb.project_score, weight: '10%', color: 'bg-pink-500' },
                ].map(({ label, val, weight, color }) => (
                  <div key={label} className="text-center">
                    <div className={cn("text-lg font-bold mb-1", getScoreColor(val))}>{val.toFixed(1)}</div>
                    <div className="h-2 bg-gray-200 rounded-full overflow-hidden mb-1">
                      <div className={cn("h-full rounded-full", color)} style={{ width: `${val}%` }} />
                    </div>
                    <p className="text-xs text-gray-600 font-medium">{label}</p>
                    <p className="text-xs text-gray-400">weight: {weight}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Career insights */}
            {c.career_insights && (
              <div className="mt-3 p-4 bg-blue-50 rounded-xl border border-blue-100">
                <div className="flex items-center gap-2 mb-1">
                  <TrendingUp className="w-4 h-4 text-blue-600" />
                  <span className="text-xs font-semibold text-blue-800 uppercase tracking-wider">Career Insights</span>
                </div>
                <p className="text-sm text-blue-900">{c.career_insights}</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
