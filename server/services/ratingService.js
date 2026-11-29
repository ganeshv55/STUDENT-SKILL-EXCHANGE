import { db } from '../database/connection.js'
import { formatDate, uid } from '../utils/format.js'
import { cleanText, HttpError } from '../utils/validate.js'
import { logActivity } from './activityService.js'
import { getPublicUser } from './studentService.js'

export function listRatingsForUser(userId) {
  const given = db
    .prepare(`
      SELECT id, author_id AS authorId, student_id AS studentId, rating, feedback, date
      FROM ratings
      WHERE author_id = ?
      ORDER BY created_at DESC, rowid DESC
    `)
    .all(userId)

  const received = db
    .prepare(`
      SELECT r.id, r.author_id AS authorId, u.name AS authorName, r.student_id AS studentId,
             r.rating, r.feedback, r.date
      FROM ratings r
      JOIN users u ON u.id = r.author_id
      WHERE r.student_id = ?
      ORDER BY r.created_at DESC, r.rowid DESC
    `)
    .all(userId)

  return { given, received }
}

export function addRating(userId, input) {
  const studentId = cleanText(input.studentId, 'Student', { min: 1, max: 64 })
  const rating = Number(input.rating)
  const feedback = cleanText(input.feedback, 'Feedback', { min: 2, max: 1000 })

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new HttpError(400, 'Rating must be an integer from 1 to 5.')
  }
  if (studentId === userId) throw new HttpError(400, 'You cannot rate yourself.')

  const peer = getPublicUser(studentId)
  if (!peer) throw new HttpError(404, 'Student not found.')

  const actor = getPublicUser(userId)
  const id = uid('rt')

  db.prepare(`
    INSERT INTO ratings (id, author_id, student_id, rating, feedback, date, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(id, userId, studentId, rating, feedback, formatDate(), Date.now())

  logActivity('RATING', `${actor?.name || 'Student'} rated ${peer.name} (${rating}/5)`, actor?.name)
  return { id, studentId }
}
