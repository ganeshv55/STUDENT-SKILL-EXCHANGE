import { COOKIE_NAME, SESSION_TTL_MS } from '../config/env.js'
import { userIdForToken } from '../services/authService.js'

export function parseCookies(cookieHeader = '') {
  const cookies = {}
  if (!cookieHeader) return cookies
  for (const part of String(cookieHeader).split(';')) {
    const idx = part.indexOf('=')
    if (idx === -1) continue
    const key = part.slice(0, idx).trim()
    const value = part.slice(idx + 1).trim()
    if (key) {
      try {
        cookies[key] = decodeURIComponent(value)
      } catch {
        cookies[key] = value
      }
    }
  }
  return cookies
}

export function extractTokenFromHeaders(headers = {}) {
  const auth = headers.authorization || ''
  if (auth.startsWith('Bearer ')) return auth.slice(7).trim()
  const cookies = parseCookies(headers.cookie || '')
  return cookies[COOKIE_NAME] || ''
}

export function setAuthCookie(res, token) {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: false, // LAN deployment serves plain HTTP on local Wi-Fi IPv4 addresses
    path: '/',
    maxAge: SESSION_TTL_MS,
  })
}

export function clearAuthCookie(res) {
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: false,
    path: '/',
  })
}

export function attachAuth(req, res, next) {
  const token = extractTokenFromHeaders(req.headers)
  req.authToken = token
  req.userId = token ? userIdForToken(token) : null
  next()
}

export function requireAuth(req, res, next) {
  if (!req.userId) {
    return res.status(401).json({ error: 'Sign in required.' })
  }
  next()
}
