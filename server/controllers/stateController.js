import { asyncHandler } from '../middleware/errorHandler.js'
import { getFullStateForUser } from '../services/stateService.js'

export const getState = asyncHandler(async (req, res) => {
  const onlineIds = req.app.locals.realtime?.getOnlineUserIds?.()
  res.json(getFullStateForUser(req.userId, onlineIds))
})
