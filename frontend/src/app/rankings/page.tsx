'use client'
import { useEffect, useState } from 'react'
import { rankingsApi, jobsApi, candidatesApi, type Job } from '@/lib/api'
import { cn, formatDate, getScoreColor, downloadBlob } from '@/lib/utils'
import { Trophy, Zap, Download, Trash2, ChevronRight, Loader2, Users } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

export default function RankingsPage() {
  const [rankings, setRankings] = useState<any[]>([])
  const [jobs, setJobs] = useState<Job[]>([])
  const [loading, setLoading] = useState(true)
  const [ranking, setRanking] = useState<string | null>(null)
  const router = useRouter()

  useEffect(() => {
    async function load() {
      try {
        const [rankRes, jobRes] = await Promise.all([rankingsApi.list(), jobsApi.list()])
        setRankings(rankRes.data)
        setJobs(jobRes.data)
      } finally { setLoading(false) }
    }
    load()
  }, [])

  async function runRanking(jobId: string) {
    setRanking(jobId)
    try {
      const res = await rankingsApi.rank(jobId)
      router.push(`/rankings/${res.data.id}`)
    } catch (e: any) {
      alert(e.response?.data?.detail || 'Ranking failed. Make sure candidates exist.')
    } finally { setRanking(null) }
  }

  async function exportCsv(id: string, title: string) {
    const res = await rankingsApi.exportCsv(id)
    downloadBlob(res.data, `ranked_candidates_${title.replace(/\s+/g, '_')}.csv`)
  }

  async function deleteRanking(id: string) {
    if (!confirm('Delete this ranking?')) return
    await rankingsApi.delete(id)
    setRankings(prev => prev.filter(r => r.id !== id))
  }

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Rankings</h1>
          <p className="text-sm text-gray-500 mt-0.5">AI-powered candidate rankings</p>
        </div>
      </div>

      {/* Run new ranking */}
      {jobs.length > 0 && (
        <div className="bg-gradient-to-br from-violet-50 to-purple-50 border border-violet-100 rounded-2xl p-5 mb-6">
          <h2 className="text-sm font-semibold text-violet-900 mb-3 flex items-center gap-2">
            <Zap className="w-4 h-4 text-violet-600" /> Run New Ranking
          </h2>
          <div className="flex flex-wrap gap-2">
            {jobs.map(job => (
              <button
                key={job.id}
                onClick={() => runRanking(job.id)}
                disabled={ranking === job.id}
                className="flex items-center gap-2 px-3 py-2 text-sm bg-white border border-violet-200 text-violet-700 rounded-xl hover:bg-violet-50 disabled:opacity-50 transition-colors font-medium shadow-sm"
              >
                {ranking === job.id
                  ? <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Ranking all candidates…</>
                  : <><Zap className="w-3.5 h-3.5" /> {job.title}</>
                }
              </button>
            ))}
          </div>
          <p className="text-xs text-violet-500 mt-2">Rankings run against ALL candidates in the system</p>
        </div>
      )}

      {/* Rankings list */}
      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="w-6 h-6 animate-spin text-violet-500" /></div>
      ) : rankings.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-gray-200 p-16 text-center">
          <Trophy className="w-12 h-12 text-gray-200 mx-auto mb-3" />
          <p className="text-sm font-medium text-gray-500">No rankings yet</p>
          <p className="text-xs text-gray-400 mt-1">Post a job and add candidates, then run a ranking</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {rankings.map(r => (
            <div key={r.id} className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-4 flex-1 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center flex-shrink-0">
                    <Trophy className="w-5 h-5 text-amber-600" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-semibold text-gray-900">{r.job_title}</h3>
                    <div className="flex items-center gap-3 mt-0.5">
                      <span className="text-xs text-gray-500 flex items-center gap-1">
                        <Users className="w-3 h-3" /> {r.total_candidates} candidates
                      </span>
                      {r.top_score > 0 && (
                        <span className={cn("text-xs font-semibold", getScoreColor(r.top_score))}>
                          Top: {r.top_score.toFixed(1)}
                        </span>
                      )}
                      <span className="text-xs text-gray-400">{formatDate(r.created_at)}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => exportCsv(r.id, r.job_title)}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-600 bg-gray-50 border border-gray-200 rounded-lg hover:bg-gray-100 transition-colors">
                    <Download className="w-3 h-3" /> CSV
                  </button>
                  <Link href={`/rankings/${r.id}`}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-violet-600 bg-violet-50 border border-violet-200 rounded-lg hover:bg-violet-100 transition-colors">
                    View Results <ChevronRight className="w-3 h-3" />
                  </Link>
                  <button onClick={() => deleteRanking(r.id)}
                    className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
