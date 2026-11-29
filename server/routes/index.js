import { Router } from 'express'
import authRoutes from './authRoutes.js'
import chatRoutes from './chatRoutes.js'
import networkRoutes from './networkRoutes.js'
import ratingRoutes from './ratingRoutes.js'
import requestRoutes from './requestRoutes.js'
import sessionRoutes from './sessionRoutes.js'
import skillRoutes from './skillRoutes.js'
import stateRoutes from './stateRoutes.js'
import studentRoutes from './studentRoutes.js'

const router = Router()

router.use(networkRoutes)
router.use('/auth', authRoutes)
router.use('/state', stateRoutes)
router.use(studentRoutes)
router.use('/skills', skillRoutes)
router.use('/requests', requestRoutes)
router.use('/conversations', chatRoutes)
router.use('/sessions', sessionRoutes)
router.use('/ratings', ratingRoutes)

export default router
