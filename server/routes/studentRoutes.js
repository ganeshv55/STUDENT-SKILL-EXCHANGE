import { Router } from 'express'
import * as studentController from '../controllers/studentController.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()

router.get('/students', requireAuth, studentController.listStudents)
router.get('/students/:id', requireAuth, studentController.getStudentById)
router.post('/profile', requireAuth, studentController.updateProfile)
router.patch('/profile', requireAuth, studentController.updateProfile)

export default router
