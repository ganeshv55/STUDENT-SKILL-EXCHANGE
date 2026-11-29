import { asyncHandler } from '../middleware/errorHandler.js'
import * as sessionService from '../services/sessionService.js'
import { getFullStateForUser } from '../services/stateService.js'

export const listSessions = asyncHandler(async (req, res) => {
  res.json({ sessions: sessionService.listSessionsForUser(req.userId) })
})

export const createSession = asyncHandler(async (req, res) => {
  const created = sessionService.addSession(req.userId, req.body || {})
  const realtime = req.app.locals.realtime
  const onlineIds = realtime?.getOnlineUserIds?.()
  realtime?.emitToUsers?.([created.ownerId, created.studentId], 'state:refresh', {
    reason: 'session:new',
  })
  res.status(201).json(getFullStateForUser(req.userId, onlineIds))
})

export const updateSession = asyncHandler(async (req, res) => {
  const updated = sessionService.updateSession(req.userId, req.params.id, req.body || {})
  const realtime = req.app.locals.realtime
  const onlineIds = realtime?.getOnlineUserIds?.()
  realtime?.emitToUsers?.([updated.ownerId, updated.studentId], 'state:refresh', {
    reason: 'session:update',
  })
  res.json(getFullStateForUser(req.userId, onlineIds))
})
