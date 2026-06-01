'use client'
import { useEffect, useState } from 'react'
import { analyticsApi, rankingsApi, type Analytics } from '@/lib/api'
import { Users, Briefcase, Trophy, TrendingUp, Brain, Zap, ArrowRight } from 'lucide-react'
import { cn, getScoreColor, formatDate } from '@/lib/utils'
import Link from 'next/link'

export default function DashboardPage() {
  const [analytics, setAnalytics] = useState<Analytics | null>(null)
  const [recentRankings, setRecentRankings] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      try {
        const [analyticsRes, rankingsRes] = await Promise.all([
          analyticsApi.get(),
          rankingsApi.list(),
        ])
        setAnalytics(analyticsRes.data)
        setRecentRankings(rankingsRes.data.slice(0, 5))
      } catch (e) {
        console.error(e)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const stats = analytics ? [
    { label: 'Total Candidates', value: analytics.total_candidates, icon: Users, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: 'Active Jobs', value: analytics.total_jobs, icon: Briefcase, color: 'text-violet-600', bg: 'bg-violet-50' },
    { label: 'Rankings Run', value: analytics.total_rankings, icon: Trophy, color: 'text-amber-600', bg: 'bg-amber-50' },
    { label: 'Avg Match Score', value: analytics.avg_score ? `${analytics.avg_score}%` : '-', icon: TrendingUp, color: 'text-emerald-600', bg: 'bg-emerald-50' },
  ] : []

  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-violet-600 to-purple-700 flex items-center justify-center shadow-lg shadow-violet-200">
            <Brain className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">TalentMind AI</h1>
            <p className="text-sm text-gray-500">Intelligent Candidate Discovery Dashboard</p>
          </div>
        </div>
      </div>

      {/* Stats */}
      {loading ? (
        <div className="grid grid-cols-4 gap-4 mb-8">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-white rounded-2xl p-5 border border-gray-100 animate-pulse h-28" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {stats.map(({ label, value, icon: Icon, color, bg }) => (
            <div key={label} className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
              <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center mb-3", bg)}>
                <Icon className={cn("w-5 h-5", color)} />
              </div>
              <p className="text-2xl font-bold text-gray-900">{value}</p>
              <p className="text-sm text-gray-500 mt-0.5">{label}</p>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-3 gap-6">
        {/* Quick actions */}
        <div className="col-span-1 bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
          <h2 className="font-semibold text-gray-800 mb-4">Quick Actions</h2>
          <div className="space-y-2">
            {[
              { href: '/jobs', label: 'Post a Job', desc: 'Upload job description', icon: Briefcase, color: 'text-violet-600 bg-violet-50' },
              { href: '/candidates', label: 'Add Candidates', desc: 'Upload resumes', icon: Users, color: 'text-blue-600 bg-blue-50' },
              { href: '/rankings', label: 'Run Rankings', desc: 'AI-powered ranking', icon: Zap, color: 'text-amber-600 bg-amber-50' },
            ].map(({ href, label, desc, icon: Icon, color }) => (
              <Link key={href} href={href}
                className="flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 transition-colors group"
              >
                <div className={cn("w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0", color)}>
                  <Icon className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-800">{label}</p>
                  <p className="text-xs text-gray-500">{desc}</p>
                </div>
                <ArrowRight className="w-4 h-4 text-gray-300 group-hover:text-gray-500 transition-colors" />
              </Link>
            ))}
          </div>
        </div>

        {/* Recent rankings */}
        <div className="col-span-2 bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-800">Recent Rankings</h2>
            <Link href="/rankings" className="text-xs text-violet-600 hover:text-violet-700 font-medium">
              View all →
            </Link>
          </div>
          {recentRankings.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Trophy className="w-10 h-10 text-gray-200 mb-3" />
              <p className="text-sm text-gray-400">No rankings yet</p>
              <p className="text-xs text-gray-400 mt-1">Run your first ranking to see results here</p>
            </div>
          ) : (
            <div className="space-y-2">
              {recentRankings.map((r) => (
                <Link key={r.id} href={`/rankings/${r.id}`}
                  className="flex items-center gap-4 p-3 rounded-xl hover:bg-gray-50 transition-colors"
                >
                  <div className="w-9 h-9 rounded-lg bg-amber-50 flex items-center justify-center flex-shrink-0">
                    <Trophy className="w-4 h-4 text-amber-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-800 truncate">{r.job_title}</p>
                    <p className="text-xs text-gray-500">{r.total_candidates} candidates · {formatDate(r.created_at)}</p>
                  </div>
                  {r.top_score > 0 && (
                    <span className={cn("text-sm font-bold", getScoreColor(r.top_score))}>
                      {r.top_score.toFixed(1)}
                    </span>
                  )}
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Top candidates */}
        {analytics?.top_candidates && analytics.top_candidates.length > 0 && (
          <div className="col-span-3 bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
            <h2 className="font-semibold text-gray-800 mb-4">Top Performing Candidates</h2>
            <div className="grid grid-cols-5 gap-3">
              {analytics.top_candidates.map((c, i) => (
                <div key={i} className="p-4 rounded-xl bg-gray-50 border border-gray-100">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-7 h-7 rounded-full bg-violet-100 flex items-center justify-center">
                      <span className="text-xs font-bold text-violet-700">#{i + 1}</span>
                    </div>
                  </div>
                  <p className="text-sm font-semibold text-gray-800 truncate">{c.name}</p>
                  <p className="text-xs text-gray-500 truncate mb-2">{c.job_title}</p>
                  <span className={cn("text-lg font-bold", getScoreColor(c.score))}>{c.score.toFixed(1)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
