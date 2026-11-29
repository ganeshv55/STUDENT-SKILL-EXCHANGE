import { Router } from 'express'
import * as sessionController from '../controllers/sessionController.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()

router.get('/', requireAuth, sessionController.listSessions)
router.post('/', requireAuth, sessionController.createSession)
router.patch('/:id', requireAuth, sessionController.updateSession)

export default router
