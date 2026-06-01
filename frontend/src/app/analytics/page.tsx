'use client'
import { useEffect, useState } from 'react'
import { analyticsApi, type Analytics } from '@/lib/api'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  PieChart, Pie, Cell, ResponsiveContainer, Legend
} from 'recharts'
import { BarChart3, Users, Briefcase, Trophy, TrendingUp, Loader2 } from 'lucide-react'
import { cn, getScoreColor } from '@/lib/utils'

const CHART_COLORS = ['#7c3aed', '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#06b6d4', '#84cc16']

export default function AnalyticsPage() {
  const [analytics, setAnalytics] = useState<Analytics | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    analyticsApi.get().then(r => setAnalytics(r.data)).finally(() => setLoading(false))
  }, [])

  if (loading) return (
    <div className="flex justify-center py-20">
      <Loader2 className="w-6 h-6 animate-spin text-violet-500" />
    </div>
  )

  if (!analytics) return <div className="p-8 text-gray-500">No analytics data</div>

  const stats = [
    { label: 'Total Candidates', value: analytics.total_candidates, icon: Users, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: 'Active Jobs', value: analytics.total_jobs, icon: Briefcase, color: 'text-violet-600', bg: 'bg-violet-50' },
    { label: 'Rankings Run', value: analytics.total_rankings, icon: Trophy, color: 'text-amber-600', bg: 'bg-amber-50' },
    { label: 'Avg Match Score', value: analytics.avg_score ? `${analytics.avg_score.toFixed(1)}` : '—', icon: TrendingUp, color: 'text-emerald-600', bg: 'bg-emerald-50' },
  ]

  return (
    <div className="p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Analytics</h1>
        <p className="text-sm text-gray-500 mt-0.5">Insights from your talent pipeline</p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-4 gap-4 mb-6">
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

      <div className="grid grid-cols-2 gap-6 mb-6">
        {/* Score distribution */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
          <h2 className="font-semibold text-gray-800 mb-4">Score Distribution</h2>
          {analytics.score_distribution.every(d => d.count === 0) ? (
            <div className="flex items-center justify-center h-48 text-gray-300">
              <p className="text-sm">No ranking data yet</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={analytics.score_distribution} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="range" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{ borderRadius: '12px', border: '1px solid #e5e7eb', fontSize: 12 }}
                />
                <Bar dataKey="count" fill="#7c3aed" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Top skills in demand */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
          <h2 className="font-semibold text-gray-800 mb-4">Top Skills in Demand</h2>
          {analytics.top_skills_demand.length === 0 ? (
            <div className="flex items-center justify-center h-48 text-gray-300">
              <p className="text-sm">No job data yet</p>
            </div>
          ) : (
            <div className="space-y-2">
              {analytics.top_skills_demand.slice(0, 8).map(({ skill, count }, i) => {
                const max = analytics.top_skills_demand[0].count
                return (
                  <div key={skill} className="flex items-center gap-3">
                    <span className="text-xs text-gray-500 w-4 text-right">{i + 1}</span>
                    <span className="text-sm text-gray-700 w-32 truncate capitalize">{skill}</span>
                    <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full bg-violet-500 transition-all"
                        style={{ width: `${(count / max) * 100}%` }}
                      />
                    </div>
                    <span className="text-xs text-gray-400 w-6 text-right">{count}</span>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* Top candidates */}
      {analytics.top_candidates.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
          <h2 className="font-semibold text-gray-800 mb-4">Best Performing Candidates</h2>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100">
                  {['Rank', 'Name', 'Job', 'Score', 'Recommendation'].map(h => (
                    <th key={h} className="py-2 px-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {analytics.top_candidates.map((c, i) => (
                  <tr key={i} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                    <td className="py-3 px-3">
                      <span className="w-6 h-6 rounded-full bg-violet-100 text-violet-700 text-xs font-bold flex items-center justify-center">
                        {i + 1}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-sm font-medium text-gray-900">{c.name}</td>
                    <td className="py-3 px-3 text-sm text-gray-500">{c.job_title}</td>
                    <td className="py-3 px-3">
                      <span className={cn("text-sm font-bold", getScoreColor(c.score))}>
                        {c.score.toFixed(1)}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span className="text-xs text-gray-600">{c.recommendation.split('–')[0].trim()}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
