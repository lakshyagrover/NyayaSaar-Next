const TIME_ZONE = 'Asia/Kolkata'

export function formatDate(date, options = { day: 'numeric', month: 'short', year: 'numeric' }) {
  if (!date) return ''
  return new Date(date).toLocaleDateString('en-IN', { ...options, timeZone: TIME_ZONE })
}

export function dayKey(date) {
  return new Date(date).toLocaleDateString('en-CA', { timeZone: TIME_ZONE })
}

export function daysUntil(date) {
  const diff = Date.parse(dayKey(date)) - Date.parse(dayKey(new Date()))
  return Math.round(diff / (1000 * 60 * 60 * 24))
}

export function greeting() {
  const hour = Number(new Date().toLocaleString('en-US', { timeZone: TIME_ZONE, hour: 'numeric', hourCycle: 'h23' }))
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

export function formatFileSize(bytes) {
  if (!bytes) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export const CITATION_LABEL = { case_law: 'Case', case_name: 'Case', statute: 'Act', section: 'Section' }
export const CITATION_BOX = { case_law: 'badge-case', case_name: 'badge-case', statute: 'badge-act', section: 'badge-section' }
