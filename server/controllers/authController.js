import { clearAuthCookie, setAuthCookie } from '../middleware/auth.js'
import { asyncHandler } from '../middleware/errorHandler.js'
import * as authService from '../services/authService.js'
import { getFullStateForUser } from '../services/stateService.js'

function clientMeta(req) {
  return {
    userAgent: req.headers['user-agent'] || '',
    ip: req.ip || req.socket?.remoteAddress || '',
  }
}

export const login = asyncHandler(async (req, res) => {
  const { token, userId } = authService.login(req.body?.email, req.body?.password, clientMeta(req))
  setAuthCookie(res, token)
  const onlineIds = req.app.locals.realtime?.getOnlineUserIds?.()
  res.json(getFullStateForUser(userId, onlineIds))
})

export const loginDemo = asyncHandler(async (req, res) => {
  const { token, userId } = authService.loginDemo(clientMeta(req))
  setAuthCookie(res, token)
  const onlineIds = req.app.locals.realtime?.getOnlineUserIds?.()
  res.json(getFullStateForUser(userId, onlineIds))
})

export const register = asyncHandler(async (req, res) => {
  const { token, userId } = authService.register(req.body || {}, clientMeta(req))
  setAuthCookie(res, token)
  const onlineIds = req.app.locals.realtime?.getOnlineUserIds?.()
  req.app.locals.realtime?.io?.emit('state:refresh', { reason: 'new_student' })
  res.status(201).json(getFullStateForUser(userId, onlineIds))
})

export const logout = asyncHandler(async (req, res) => {
  authService.logout(req.authToken)
  clearAuthCookie(res)
  res.json({ ok: true })
})

export const me = asyncHandler(async (req, res) => {
  const onlineIds = req.app.locals.realtime?.getOnlineUserIds?.()
  res.json(getFullStateForUser(req.userId, onlineIds))
})
