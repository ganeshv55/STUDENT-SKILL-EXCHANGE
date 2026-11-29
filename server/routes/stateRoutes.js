import { Router } from 'express'
import * as stateController from '../controllers/stateController.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()

router.get('/', requireAuth, stateController.getState)

export default router
