import { Router } from 'express'
import * as networkController from '../controllers/networkController.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()

router.get('/health', networkController.getHealth)
router.get('/network', requireAuth, networkController.getNetwork)

export default router
