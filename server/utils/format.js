import { randomBytes } from 'node:crypto'

export function uid(prefix) {
  return `${prefix}-${Date.now()}-${randomBytes(3).toString('hex')}`
}

export function formatTime(date = new Date()) {
  return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
}

export function formatDate(date = new Date()) {
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export function availabilityTag(text = '') {
  const value = String(text).toLowerCase()
  if (value.includes('weekend')) return 'Weekend'
  if (value.includes('evening')) return 'Evenings'
  return 'Flexible'
}
