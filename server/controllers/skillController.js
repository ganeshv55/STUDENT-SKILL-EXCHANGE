import { asyncHandler } from '../middleware/errorHandler.js'
import * as skillService from '../services/skillService.js'
import { getFullStateForUser } from '../services/stateService.js'

export const listCatalog = asyncHandler(async (req, res) => {
  res.json({ skills: skillService.listSkillCatalog() })
})

export const mutateSkill = asyncHandler(async (req, res) => {
  const { action, kind, index, skill } = req.body || {}
  if (action === 'remove') {
    skillService.removeSkill(req.userId, kind, index)
  } else if (action === 'update') {
    skillService.updateSkill(req.userId, kind, index, skill)
  } else {
    skillService.addSkill(req.userId, kind, skill)
  }
  const onlineIds = req.app.locals.realtime?.getOnlineUserIds?.()
  req.app.locals.realtime?.io?.emit('state:refresh', { reason: 'skills' })
  res.status(action ? 200 : 201).json(getFullStateForUser(req.userId, onlineIds))
})
