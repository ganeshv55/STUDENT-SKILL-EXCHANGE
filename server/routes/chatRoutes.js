import { Router } from 'express'
import * as chatController from '../controllers/chatController.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()

router.get('/', requireAuth, chatController.listConversations)
router.post('/', requireAuth, chatController.startConversation)
router.post('/:id/messages', requireAuth, chatController.sendMessage)
router.post('/:id/read', requireAuth, chatController.markRead)

export default router
