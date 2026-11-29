import { asyncHandler } from '../middleware/errorHandler.js'
import * as requestService from '../services/requestService.js'
import { getFullStateForUser } from '../services/stateService.js'

export const listRequests = asyncHandler(async (req, res) => {
  res.json({ requests: requestService.listRequestsForUser(req.userId) })
})

export const createRequest = asyncHandler(async (req, res) => {
  const created = requestService.sendRequest(req.userId, req.body || {})
  const realtime = req.app.locals.realtime
  const onlineIds = realtime?.getOnlineUserIds?.()
  realtime?.emitToUsers?.([created.fromId, created.toId], 'state:refresh', { reason: 'request:new' })
  res.status(201).json(getFullStateForUser(req.userId, onlineIds))
})

export const updateStatus = asyncHandler(async (req, res) => {
  const updated = requestService.updateRequestStatus(req.userId, req.params.id, req.body?.status)
  const realtime = req.app.locals.realtime
  const onlineIds = realtime?.getOnlineUserIds?.()
  realtime?.emitToUsers?.([updated.fromId, updated.toId], 'state:refresh', {
    reason: 'request:status',
  })
  res.json(getFullStateForUser(req.userId, onlineIds))
})
