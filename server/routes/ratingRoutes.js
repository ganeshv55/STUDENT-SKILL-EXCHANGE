import { Router } from 'express'
import * as ratingController from '../controllers/ratingController.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()

router.get('/', requireAuth, ratingController.listRatings)
router.post('/', requireAuth, ratingController.createRating)

export default router
