import { asyncHandler } from '../middleware/errorHandler.js'
import * as chatService from '../services/chatService.js'
import { getFullStateForUser } from '../services/stateService.js'

export const listConversations = asyncHandler(async (req, res) => {
  res.json({ conversations: chatService.listConversationsForUser(req.userId) })
})

export const startConversation = asyncHandler(async (req, res) => {
  const result = chatService.startConversation(req.userId, req.body?.studentId)
  const realtime = req.app.locals.realtime
  const onlineIds = realtime?.getOnlineUserIds?.()
  if (result.created) {
    realtime?.emitToUsers?.([req.userId, result.otherId], 'state:refresh', {
      reason: 'conversation:new',
    })
  }
  res.status(result.created ? 201 : 200).json({
    conversationId: result.conversationId,
    ...getFullStateForUser(req.userId, onlineIds),
  })
})

export const sendMessage = asyncHandler(async (req, res) => {
  const result = chatService.sendMessage(req.userId, req.params.id, req.body?.text)
  const realtime = req.app.locals.realtime
  const onlineIds = realtime?.getOnlineUserIds?.()
  realtime?.emitToUsers?.(result.members, 'message:new', {
    conversationId: result.conversationId,
    message: result.message,
  })
  realtime?.emitToUsers?.(result.members, 'state:refresh', { reason: 'message' })
  res.status(201).json(getFullStateForUser(req.userId, onlineIds))
})

export const markRead = asyncHandler(async (req, res) => {
  chatService.markConversationRead(req.userId, req.params.id)
  const onlineIds = req.app.locals.realtime?.getOnlineUserIds?.()
  res.json(getFullStateForUser(req.userId, onlineIds))
})
