'use client'
import { useEffect, useState, useRef } from 'react'
import { candidatesApi, type Candidate } from '@/lib/api'
import { cn, formatDate } from '@/lib/utils'
import {
  Users, Plus, Upload, Search, Trash2, Eye, FileText,
  Github, Linkedin, X, ChevronDown, ChevronUp, Loader2
} from 'lucide-react'
import Link from 'next/link'

export default function CandidatesPage() {
  const [candidates, setCandidates] = useState<Candidate[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [formTab, setFormTab] = useState<'manual' | 'resume'>('manual')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => { fetchCandidates() }, [])

  async function fetchCandidates() {
    try {
      const res = await candidatesApi.list()
      setCandidates(res.data)
    } finally { setLoading(false) }
  }

  async function deleteCandidate(id: string) {
    if (!confirm('Delete this candidate?')) return
    await candidatesApi.delete(id)
    setCandidates(prev => prev.filter(c => c.id !== id))
  }

  const filtered = candidates.filter(c =>
    c.full_name.toLowerCase().includes(search.toLowerCase()) ||
    c.email.toLowerCase().includes(search.toLowerCase()) ||
    c.skills.some(s => s.toLowerCase().includes(search.toLowerCase()))
  )

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Candidates</h1>
          <p className="text-sm text-gray-500 mt-0.5">{candidates.length} total candidates</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => { setShowForm(true); setFormTab('resume') }}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors">
            <Upload className="w-4 h-4" /> Upload Resume
          </button>
          <button onClick={() => { setShowForm(true); setFormTab('manual') }}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-violet-600 rounded-xl hover:bg-violet-700 transition-colors">
            <Plus className="w-4 h-4" /> Add Candidate
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Search by name, email, or skill..."
          className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-400"
        />
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-6 h-6 animate-spin text-violet-500" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <Users className="w-12 h-12 text-gray-200 mb-3" />
            <p className="text-sm text-gray-500">No candidates found</p>
            <p className="text-xs text-gray-400 mt-1">Add candidates to get started</p>
          </div>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                {['Candidate', 'Experience', 'Skills', 'Location', 'Added', 'Actions'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.map(c => (
                <tr key={c.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-violet-100 flex items-center justify-center flex-shrink-0">
                        <span className="text-xs font-bold text-violet-700">{c.full_name[0]}</span>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-900">{c.full_name}</p>
                        <p className="text-xs text-gray-500">{c.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-600">{c.total_experience_years}y</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1 max-w-xs">
                      {c.skills.slice(0, 3).map(s => (
                        <span key={s} className="px-2 py-0.5 text-xs bg-blue-50 text-blue-700 rounded-md">{s}</span>
                      ))}
                      {c.skills.length > 3 && (
                        <span className="px-2 py-0.5 text-xs bg-gray-100 text-gray-500 rounded-md">+{c.skills.length - 3}</span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-500">{c.location || '-'}</td>
                  <td className="px-4 py-3 text-xs text-gray-400">{formatDate(c.created_at)}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1">
                      {c.github_url && (
                        <a href={c.github_url} target="_blank" rel="noreferrer"
                          className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
                          <Github className="w-3.5 h-3.5" />
                        </a>
                      )}
                      <button onClick={() => deleteCandidate(c.id)}
                        className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Add Candidate Modal */}
      {showForm && (
        <AddCandidateModal
          tab={formTab}
          onClose={() => { setShowForm(false); setError(''); setSuccess('') }}
          onSuccess={() => { fetchCandidates(); setShowForm(false) }}
        />
      )}
    </div>
  )
}

// ── Add Candidate Modal ────────────────────────────────────────────────────────
function AddCandidateModal({ tab, onClose, onSuccess }: {
  tab: 'manual' | 'resume'
  onClose: () => void
  onSuccess: () => void
}) {
  const [activeTab, setActiveTab] = useState(tab)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const [fileName, setFileName] = useState('')

  // Manual form state
  const [form, setForm] = useState({
    full_name: '', email: '', phone: '', location: '',
    linkedin_url: '', github_url: '', github_repos: 0,
    github_commits_approx: 0, open_source_contributions: 0,
    kaggle_url: '', kaggle_competitions: 0,
    leetcode_url: '', leetcode_problems_solved: 0,
    portfolio_url: '', total_experience_years: 0,
    skills: '', certifications: '', education: '',
    achievements: '',
  })

  // Work experience
  const [workExp, setWorkExp] = useState([
    { company: '', role: '', start_date: '', end_date: 'Present', description: '' }
  ])

  async function handleManualSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSubmitting(true); setError('')
    try {
      await candidatesApi.create({
        ...form,
        skills: form.skills.split(',').map(s => s.trim()).filter(Boolean),
        certifications: form.certifications.split(',').map(s => s.trim()).filter(Boolean),
        achievements: form.achievements.split('\n').map(s => s.trim()).filter(Boolean),
        work_experience: workExp.filter(w => w.company && w.role),
        projects: [],
      } as any)
      onSuccess()
    } catch (e: any) {
      setError(e.response?.data?.detail || 'Failed to add candidate')
    } finally { setSubmitting(false) }
  }

  async function handleResumeSubmit(e: React.FormEvent) {
    e.preventDefault()
    const file = fileRef.current?.files?.[0]
    if (!file) { setError('Please select a resume file'); return }
    setSubmitting(true); setError('')
    const fd = new FormData(e.target as HTMLFormElement)
    fd.set('file', file)
    try {
      await candidatesApi.uploadResume(fd)
      onSuccess()
    } catch (e: any) {
      setError(e.response?.data?.detail || 'Failed to upload resume')
    } finally { setSubmitting(false) }
  }

  const inputCls = "w-full px-3 py-2 text-sm bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-400"
  const labelCls = "block text-xs font-medium text-gray-600 mb-1"

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">Add Candidate</h2>
          <button onClick={onClose} className="p-1.5 hover:bg-gray-100 rounded-lg">
            <X className="w-4 h-4 text-gray-500" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-100 px-5">
          {(['manual', 'resume'] as const).map(t => (
            <button key={t} onClick={() => setActiveTab(t)}
              className={cn("px-4 py-3 text-sm font-medium border-b-2 transition-colors capitalize",
                activeTab === t
                  ? "border-violet-600 text-violet-600"
                  : "border-transparent text-gray-500 hover:text-gray-700"
              )}>
              {t === 'manual' ? 'Manual Form' : 'Upload Resume'}
            </button>
          ))}
        </div>

        <div className="overflow-y-auto flex-1 p-5">
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm">
              {error}
            </div>
          )}

          {activeTab === 'resume' ? (
            <form onSubmit={handleResumeSubmit} className="space-y-4">
              <p className="text-sm text-gray-500">
                Upload a PDF or DOCX resume. Our AI will extract skills, experience, and projects automatically.
              </p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Full Name *</label>
                  <input name="full_name" required className={inputCls} placeholder="John Doe" />
                </div>
                <div>
                  <label className={labelCls}>Email *</label>
                  <input name="email" type="email" required className={inputCls} placeholder="john@example.com" />
                </div>
                <div>
                  <label className={labelCls}>Total Experience (years)</label>
                  <input name="total_experience_years" type="number" step="0.5" defaultValue={0} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>GitHub URL</label>
                  <input name="github_url" className={inputCls} placeholder="https://github.com/user" />
                </div>
                <div>
                  <label className={labelCls}>GitHub Repos</label>
                  <input name="github_repos" type="number" defaultValue={0} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>LeetCode Problems Solved</label>
                  <input name="leetcode_problems_solved" type="number" defaultValue={0} className={inputCls} />
                </div>
              </div>
              <div>
                <label className={labelCls}>Resume File (PDF / DOCX) *</label>
                <div
                  onClick={() => fileRef.current?.click()}
                  className="border-2 border-dashed border-gray-200 rounded-xl p-8 text-center cursor-pointer hover:border-violet-300 hover:bg-violet-50/30 transition-colors"
                >
                  <FileText className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                  <p className="text-sm text-gray-500">{fileName || 'Click to select PDF or DOCX'}</p>
                  <input
                    ref={fileRef} type="file" accept=".pdf,.docx,.doc,.txt" className="hidden"
                    onChange={e => setFileName(e.target.files?.[0]?.name || '')}
                  />
                </div>
              </div>
              <button type="submit" disabled={submitting}
                className="w-full py-2.5 text-sm font-medium text-white bg-violet-600 rounded-xl hover:bg-violet-700 disabled:opacity-50 flex items-center justify-center gap-2">
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {submitting ? 'AI is extracting data...' : 'Upload & Extract with AI'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleManualSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Full Name *</label>
                  <input value={form.full_name} onChange={e => setForm({...form, full_name: e.target.value})}
                    required className={inputCls} placeholder="John Doe" />
                </div>
                <div>
                  <label className={labelCls}>Email *</label>
                  <input value={form.email} onChange={e => setForm({...form, email: e.target.value})}
                    required type="email" className={inputCls} placeholder="john@example.com" />
                </div>
                <div>
                  <label className={labelCls}>Phone</label>
                  <input value={form.phone} onChange={e => setForm({...form, phone: e.target.value})}
                    className={inputCls} placeholder="+1 234 567 8900" />
                </div>
                <div>
                  <label className={labelCls}>Location</label>
                  <input value={form.location} onChange={e => setForm({...form, location: e.target.value})}
                    className={inputCls} placeholder="San Francisco, CA" />
                </div>
                <div>
                  <label className={labelCls}>Total Experience (years) *</label>
                  <input value={form.total_experience_years} type="number" step="0.5"
                    onChange={e => setForm({...form, total_experience_years: parseFloat(e.target.value)})}
                    required className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Education</label>
                  <input value={form.education} onChange={e => setForm({...form, education: e.target.value})}
                    className={inputCls} placeholder="B.S. Computer Science, MIT" />
                </div>
              </div>

              <div>
                <label className={labelCls}>Skills * (comma-separated)</label>
                <input value={form.skills} onChange={e => setForm({...form, skills: e.target.value})}
                  required className={inputCls} placeholder="Python, React, AWS, Docker, PostgreSQL" />
              </div>

              <div>
                <label className={labelCls}>Certifications (comma-separated)</label>
                <input value={form.certifications} onChange={e => setForm({...form, certifications: e.target.value})}
                  className={inputCls} placeholder="AWS Solutions Architect, Google Cloud Professional" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>GitHub URL</label>
                  <input value={form.github_url} onChange={e => setForm({...form, github_url: e.target.value})}
                    className={inputCls} placeholder="https://github.com/user" />
                </div>
                <div>
                  <label className={labelCls}>LinkedIn URL</label>
                  <input value={form.linkedin_url} onChange={e => setForm({...form, linkedin_url: e.target.value})}
                    className={inputCls} placeholder="https://linkedin.com/in/user" />
                </div>
                <div>
                  <label className={labelCls}>GitHub Repos</label>
                  <input value={form.github_repos} type="number" onChange={e => setForm({...form, github_repos: parseInt(e.target.value)})}
                    className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Approx. Commits</label>
                  <input value={form.github_commits_approx} type="number" onChange={e => setForm({...form, github_commits_approx: parseInt(e.target.value)})}
                    className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>LeetCode Problems</label>
                  <input value={form.leetcode_problems_solved} type="number" onChange={e => setForm({...form, leetcode_problems_solved: parseInt(e.target.value)})}
                    className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Kaggle Competitions</label>
                  <input value={form.kaggle_competitions} type="number" onChange={e => setForm({...form, kaggle_competitions: parseInt(e.target.value)})}
                    className={inputCls} />
                </div>
              </div>

              {/* Work Experience */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className={labelCls}>Work Experience</label>
                  <button type="button" onClick={() => setWorkExp([...workExp, { company: '', role: '', start_date: '', end_date: 'Present', description: '' }])}
                    className="text-xs text-violet-600 hover:text-violet-700 font-medium">+ Add</button>
                </div>
                <div className="space-y-3">
                  {workExp.map((w, i) => (
                    <div key={i} className="p-3 bg-gray-50 rounded-xl space-y-2">
                      <div className="grid grid-cols-2 gap-2">
                        <input placeholder="Company" value={w.company} className={inputCls}
                          onChange={e => { const n = [...workExp]; n[i].company = e.target.value; setWorkExp(n) }} />
                        <input placeholder="Role / Title" value={w.role} className={inputCls}
                          onChange={e => { const n = [...workExp]; n[i].role = e.target.value; setWorkExp(n) }} />
                        <input placeholder="Start (2020-01)" value={w.start_date} className={inputCls}
                          onChange={e => { const n = [...workExp]; n[i].start_date = e.target.value; setWorkExp(n) }} />
                        <input placeholder="End (Present)" value={w.end_date} className={inputCls}
                          onChange={e => { const n = [...workExp]; n[i].end_date = e.target.value; setWorkExp(n) }} />
                      </div>
                      <textarea placeholder="Brief description of responsibilities..." value={w.description} rows={2}
                        className={inputCls + " resize-none"}
                        onChange={e => { const n = [...workExp]; n[i].description = e.target.value; setWorkExp(n) }} />
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className={labelCls}>Achievements (one per line)</label>
                <textarea value={form.achievements} onChange={e => setForm({...form, achievements: e.target.value})}
                  rows={3} className={inputCls + " resize-none"}
                  placeholder="Won company hackathon&#10;Published ML paper&#10;Led team of 5 engineers" />
              </div>

              <button type="submit" disabled={submitting}
                className="w-full py-2.5 text-sm font-medium text-white bg-violet-600 rounded-xl hover:bg-violet-700 disabled:opacity-50 flex items-center justify-center gap-2">
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {submitting ? 'Saving...' : 'Add Candidate'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
