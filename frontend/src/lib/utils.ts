import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function getScoreColor(score: number): string {
  if (score >= 80) return 'text-emerald-600'
  if (score >= 65) return 'text-blue-600'
  if (score >= 50) return 'text-amber-600'
  return 'text-red-500'
}

export function getScoreBg(score: number): string {
  if (score >= 80) return 'bg-emerald-50 text-emerald-700 border-emerald-200'
  if (score >= 65) return 'bg-blue-50 text-blue-700 border-blue-200'
  if (score >= 50) return 'bg-amber-50 text-amber-700 border-amber-200'
  return 'bg-red-50 text-red-700 border-red-200'
}

export function getRecommendationColor(rec: string): string {
  const r = rec.toUpperCase()
  if (r.startsWith('STRONG_YES')) return 'bg-emerald-100 text-emerald-800'
  if (r.startsWith('YES')) return 'bg-blue-100 text-blue-800'
  if (r.startsWith('MAYBE')) return 'bg-amber-100 text-amber-800'
  return 'bg-red-100 text-red-800'
}

export function formatScore(score: number): string {
  return score.toFixed(1)
}

export function formatDate(dateStr: string): string {
  try {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric'
    })
  } catch {
    return dateStr
  }
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
