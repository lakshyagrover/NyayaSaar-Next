export const CASE_STATUSES = ['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED']
export const HEARING_STATUSES = ['SCHEDULED', 'COMPLETED', 'ADJOURNED', 'CANCELLED']

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

function checkYear(date) {
  const year = date.getFullYear()
  return year >= 1950 && year <= 2100
}

export function cleanCaseInput(input) {
  const title = String(input.title || '').trim()
  const caseNumber = String(input.caseNumber || '').trim()

  if (!title) return { error: 'Case title is required.' }
  if (!caseNumber) return { error: 'Case number is required.' }
  if (title.length > 300) return { error: 'Case title is too long.' }

  let judgmentDate = null
  if (input.judgmentDate) {
    judgmentDate = new Date(input.judgmentDate)
    if (isNaN(judgmentDate.getTime())) return { error: 'Invalid judgment date.' }
    if (!checkYear(judgmentDate)) return { error: 'Please enter a valid year (between 1950 and 2100).' }
  }

  return {
    data: {
      title,
      caseNumber,
      court: String(input.court || '').trim() || null,
      caseType: String(input.caseType || '').trim() || null,
      judgmentDate,
    },
  }
}

export function parseHearingDate(value) {
  if (!value) return { error: 'Please select a date.' }
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T12:00:00` : value)
  if (isNaN(date.getTime())) return { error: 'Invalid hearing date.' }
  if (!checkYear(date)) return { error: 'Please enter a valid year (between 1950 and 2100).' }
  return { date }
}

export function isDuplicateError(error) {
  return error?.code === 'P2002'
}
