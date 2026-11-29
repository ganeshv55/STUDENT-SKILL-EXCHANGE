import { asyncHandler } from '../middleware/errorHandler.js'
import * as ratingService from '../services/ratingService.js'
import { getFullStateForUser } from '../services/stateService.js'

export const listRatings = asyncHandler(async (req, res) => {
  res.json(ratingService.listRatingsForUser(req.userId))
})

export const createRating = asyncHandler(async (req, res) => {
  const created = ratingService.addRating(req.userId, req.body || {})
  const realtime = req.app.locals.realtime
  const onlineIds = realtime?.getOnlineUserIds?.()
  realtime?.emitToUsers?.([req.userId, created.studentId], 'state:refresh', {
    reason: 'rating:new',
  })
  res.status(201).json(getFullStateForUser(req.userId, onlineIds))
})
