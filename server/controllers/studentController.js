import { asyncHandler } from '../middleware/errorHandler.js'
import { getFullStateForUser } from '../services/stateService.js'
import * as studentService from '../services/studentService.js'
import { HttpError } from '../utils/validate.js'

export const listStudents = asyncHandler(async (req, res) => {
  const onlineIds = req.app.locals.realtime?.getOnlineUserIds?.()
  const students = studentService.discoverPeers(
    req.userId,
    {
      q: req.query.q,
      category: req.query.category || 'All',
      availability: req.query.availability || 'All',
      level: req.query.level || 'All',
    },
    onlineIds,
  )
  res.json({ students })
})

export const getStudentById = asyncHandler(async (req, res) => {
  const onlineIds = req.app.locals.realtime?.getOnlineUserIds?.()
  const student = studentService.getPublicUser(req.params.id, {
    includeEmail: false,
    onlineOverride: onlineIds ? onlineIds.has(req.params.id) : undefined,
  })
  if (!student) throw new HttpError(404, 'Student not found.')
  res.json({ student })
})

export const updateProfile = asyncHandler(async (req, res) => {
  studentService.updateProfile(req.userId, req.body || {})
  const onlineIds = req.app.locals.realtime?.getOnlineUserIds?.()
  req.app.locals.realtime?.io?.emit('state:refresh', { reason: 'profile' })
  res.json(getFullStateForUser(req.userId, onlineIds))
})
