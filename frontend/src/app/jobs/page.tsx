'use client'
import { useEffect, useState, useRef } from 'react'
import { jobsApi, rankingsApi, type Job } from '@/lib/api'
import { cn, formatDate } from '@/lib/utils'
import { Briefcase, Plus, Upload, Trash2, Zap, X, Loader2, FileText, ChevronRight } from 'lucide-react'
import { useRouter } from 'next/navigation'

export default function JobsPage() {
  const [jobs, setJobs] = useState<Job[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [ranking, setRanking] = useState<string | null>(null)
  const router = useRouter()

  useEffect(() => { fetchJobs() }, [])

  async function fetchJobs() {
    try {
      const res = await jobsApi.list()
      setJobs(res.data)
    } finally { setLoading(false) }
  }

  async function deleteJob(id: string) {
    if (!confirm('Delete this job?')) return
    await jobsApi.delete(id)
    setJobs(prev => prev.filter(j => j.id !== id))
  }

  async function runRanking(jobId: string) {
    setRanking(jobId)
    try {
      const res = await rankingsApi.rank(jobId)
      router.push(`/rankings/${res.data.id}`)
    } catch (e: any) {
      alert(e.response?.data?.detail || 'Ranking failed')
    } finally {
      setRanking(null)
    }
  }

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Jobs</h1>
          <p className="text-sm text-gray-500 mt-0.5">{jobs.length} job postings</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-violet-600 rounded-xl hover:bg-violet-700 transition-colors"
        >
          <Plus className="w-4 h-4" /> Post a Job
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-6 h-6 animate-spin text-violet-500" />
        </div>
      ) : jobs.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-gray-200 p-16 text-center">
          <Briefcase className="w-12 h-12 text-gray-200 mx-auto mb-3" />
          <p className="text-sm font-medium text-gray-500">No jobs posted yet</p>
          <p className="text-xs text-gray-400 mt-1">Post a job to start ranking candidates</p>
          <button onClick={() => setShowForm(true)}
            className="mt-4 px-4 py-2 text-sm font-medium text-violet-600 border border-violet-200 rounded-xl hover:bg-violet-50 transition-colors">
            Post First Job
          </button>
        </div>
      ) : (
        <div className="grid gap-4">
          {jobs.map(job => (
            <div key={job.id} className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-4 flex-1 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-violet-50 flex items-center justify-center flex-shrink-0">
                    <Briefcase className="w-5 h-5 text-violet-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-gray-900">{job.title}</h3>
                    <p className="text-sm text-gray-500 mt-0.5">
                      {job.company && <span>{job.company}</span>}
                      {job.location && <span> · {job.location}</span>}
                      {job.department && <span> · {job.department}</span>}
                    </p>
                    <p className="text-sm text-gray-400 mt-2 line-clamp-2">{job.description.slice(0, 200)}…</p>

                    {/* Skills tags from analysis */}
                    {job.analysis?.required_skills && (
                      <div className="flex flex-wrap gap-1 mt-3">
                        {job.analysis.required_skills.slice(0, 6).map(s => (
                          <span key={s} className="px-2 py-0.5 text-xs bg-violet-50 text-violet-700 rounded-md">{s}</span>
                        ))}
                        {job.analysis.required_skills.length > 6 && (
                          <span className="px-2 py-0.5 text-xs bg-gray-100 text-gray-500 rounded-md">
                            +{job.analysis.required_skills.length - 6} more
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  <span className="text-xs text-gray-400">{formatDate(job.created_at)}</span>
                  <button
                    onClick={() => runRanking(job.id)}
                    disabled={ranking === job.id}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-amber-500 rounded-lg hover:bg-amber-600 disabled:opacity-50 transition-colors"
                  >
                    {ranking === job.id
                      ? <><Loader2 className="w-3 h-3 animate-spin" /> Ranking…</>
                      : <><Zap className="w-3 h-3" /> Rank Candidates</>
                    }
                  </button>
                  <button onClick={() => deleteJob(job.id)}
                    className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <PostJobModal
          onClose={() => setShowForm(false)}
          onSuccess={() => { fetchJobs(); setShowForm(false) }}
        />
      )}
    </div>
  )
}

function PostJobModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const [tab, setTab] = useState<'text' | 'file'>('text')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const [fileName, setFileName] = useState('')
  const [form, setForm] = useState({ title: '', company: '', department: '', location: '', description: '' })

  const inputCls = "w-full px-3 py-2 text-sm bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-400"
  const labelCls = "block text-xs font-medium text-gray-600 mb-1"

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSubmitting(true); setError('')
    try {
      if (tab === 'text') {
        await jobsApi.create(form)
      } else {
        const file = fileRef.current?.files?.[0]
        const fd = new FormData()
        fd.append('title', form.title)
        fd.append('company', form.company)
        fd.append('department', form.department)
        fd.append('location', form.location)
        if (file) fd.append('file', file)
        else fd.append('description', form.description)
        await jobsApi.upload(fd)
      }
      onSuccess()
    } catch (e: any) {
      setError(e.response?.data?.detail || 'Failed to post job')
    } finally { setSubmitting(false) }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-xl max-h-[90vh] overflow-hidden flex flex-col">
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">Post a Job</h2>
          <button onClick={onClose} className="p-1.5 hover:bg-gray-100 rounded-lg">
            <X className="w-4 h-4 text-gray-500" />
          </button>
        </div>

        <div className="flex border-b border-gray-100 px-5">
          {(['text', 'file'] as const).map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={cn("px-4 py-3 text-sm font-medium border-b-2 transition-colors",
                tab === t ? "border-violet-600 text-violet-600" : "border-transparent text-gray-500 hover:text-gray-700"
              )}>
              {t === 'text' ? 'Paste Description' : 'Upload File'}
            </button>
          ))}
        </div>

        <div className="overflow-y-auto flex-1 p-5">
          {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm">{error}</div>}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className={labelCls}>Job Title *</label>
                <input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })}
                  required className={inputCls} placeholder="Senior ML Engineer" />
              </div>
              <div>
                <label className={labelCls}>Company</label>
                <input value={form.company} onChange={e => setForm({ ...form, company: e.target.value })}
                  className={inputCls} placeholder="Acme Corp" />
              </div>
              <div>
                <label className={labelCls}>Location</label>
                <input value={form.location} onChange={e => setForm({ ...form, location: e.target.value })}
                  className={inputCls} placeholder="Remote / NYC" />
              </div>
            </div>

            {tab === 'text' ? (
              <div>
                <label className={labelCls}>Job Description *</label>
                <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })}
                  required rows={10} className={inputCls + " resize-none"}
                  placeholder="Paste the full job description here…" />
              </div>
            ) : (
              <div>
                <label className={labelCls}>Upload JD File (PDF / DOCX / TXT)</label>
                <div onClick={() => fileRef.current?.click()}
                  className="border-2 border-dashed border-gray-200 rounded-xl p-10 text-center cursor-pointer hover:border-violet-300 hover:bg-violet-50/30 transition-colors">
                  <FileText className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                  <p className="text-sm text-gray-500">{fileName || 'Click to select file'}</p>
                  <input ref={fileRef} type="file" accept=".pdf,.docx,.doc,.txt" className="hidden"
                    onChange={e => setFileName(e.target.files?.[0]?.name || '')} />
                </div>
              </div>
            )}

            <button type="submit" disabled={submitting}
              className="w-full py-2.5 text-sm font-medium text-white bg-violet-600 rounded-xl hover:bg-violet-700 disabled:opacity-50 flex items-center justify-center gap-2">
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {submitting ? 'Posting…' : 'Post Job'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
