export class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

export function cleanText(value, label, { min, max }) {
  const text = String(value ?? '').trim()
  if (text.length < min) throw new HttpError(400, `${label} is required.`)
  if (text.length > max) throw new HttpError(400, `${label} is too long.`)
  return text
}

export function requireEnum(value, allowed, label) {
  if (!allowed.includes(value)) throw new HttpError(400, `${label} is not valid.`)
  return value
}
