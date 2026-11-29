import { Router } from 'express'
import * as requestController from '../controllers/requestController.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()

router.get('/', requireAuth, requestController.listRequests)
router.post('/', requireAuth, requestController.createRequest)
router.post('/:id/status', requireAuth, requestController.updateStatus)
router.patch('/:id/status', requireAuth, requestController.updateStatus)

export default router
