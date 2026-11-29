import { Router } from 'express'
import * as skillController from '../controllers/skillController.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()

router.get('/catalog', skillController.listCatalog)
router.post('/', requireAuth, skillController.mutateSkill)

export default router
