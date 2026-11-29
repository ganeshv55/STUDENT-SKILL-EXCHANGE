import { HttpError } from '../utils/validate.js'

export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next)

export function apiNotFound(req, res) {
  res.status(404).json({ error: `API route not found: ${req.method} ${req.originalUrl}` })
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error)
  const status = error instanceof HttpError ? error.status : 500
  if (status === 500) {
    console.error('[Server Error]', error)
  }
  res.status(status).json({
    error: status === 500 ? 'Something went wrong on the server.' : error.message,
  })
}
