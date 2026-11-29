export class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

export function cleanText(value, label, { min = 0, max = 500 } = {}) {
  const text = String(value ?? '').trim()
  if (text.length < min) throw new HttpError(400, `${label} is required.`)
  if (text.length > max) throw new HttpError(400, `${label} is too long (max ${max} characters).`)
  return text
}

export function requireEnum(value, allowed, label) {
  if (!allowed.includes(value)) throw new HttpError(400, `${label} is not valid.`)
  return value
}

export function requireEmail(value) {
  const email = cleanText(value, 'Email', { min: 5, max: 120 }).toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new HttpError(400, 'Enter a valid email address.')
  }
  return email
}

export function requireDate(value) {
  const date = cleanText(value, 'Date', { min: 10, max: 10 })
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new HttpError(400, 'Choose a valid date (YYYY-MM-DD).')
  }
  return date
}

export function requireTime(value) {
  const time = cleanText(value, 'Time', { min: 5, max: 5 })
  if (!/^\d{2}:\d{2}$/.test(time)) {
    throw new HttpError(400, 'Choose a valid time (HH:MM).')
  }
  return time
}
