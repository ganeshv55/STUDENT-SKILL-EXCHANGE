import { HttpError } from '../utils/validate.js'
import { listConversationsForUser } from './chatService.js'
import { listRatingsForUser } from './ratingService.js'
import { listRequestsForUser } from './requestService.js'
import { listSessionsForUser } from './sessionService.js'
import { listSkillCatalog } from './skillService.js'
import { getPublicUser, listPeersForUser } from './studentService.js'

export function getFullStateForUser(userId, onlineUserIds = null) {
  const user = getPublicUser(userId, {
    includeEmail: true,
    onlineOverride: onlineUserIds ? onlineUserIds.has(userId) || true : undefined,
  })
  if (!user) throw new HttpError(401, 'Sign in required.')

  const students = listPeersForUser(userId, onlineUserIds)
  const requests = listRequestsForUser(userId)
  const conversations = listConversationsForUser(userId)
  const sessions = listSessionsForUser(userId)
  const { given: ratings, received: receivedRatings } = listRatingsForUser(userId)
  const skillCatalog = listSkillCatalog()

  return {
    user,
    students,
    requests,
    conversations,
    sessions,
    ratings,
    receivedRatings,
    skillCatalog,
  }
}
