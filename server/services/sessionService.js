import { db } from '../database/connection.js'
import { uid } from '../utils/format.js'
import { cleanText, HttpError, requireDate, requireEnum, requireTime } from '../utils/validate.js'
import { logActivity } from './activityService.js'
import { getPublicUser } from './studentService.js'

const SESSION_TYPES = ['Online', 'Campus']
const SESSION_STATUSES = ['Upcoming', 'Completed', 'Cancelled']

export function listSessionsForUser(userId) {
  return db
    .prepare(`
      SELECT * FROM learning_sessions
      WHERE owner_id = ? OR student_id = ?
      ORDER BY date ASC, time ASC, rowid DESC
    `)
    .all(userId, userId)
    .map((row) => ({
      id: row.id,
      ownerId: row.owner_id,
      studentId: row.owner_id === userId ? row.student_id : row.owner_id,
      skill: row.skill,
      date: row.date,
      time: row.time,
      type: row.type,
      status: row.status,
      notes: row.notes || '',
    }))
}

export function addSession(userId, input) {
  const studentId = cleanText(input.studentId, 'Student', { min: 1, max: 64 })
  const skill = cleanText(input.skill, 'Skill', { min: 2, max: 80 })
  const date = requireDate(input.date)
  const time = requireTime(input.time)
  const type = requireEnum(input.type, SESSION_TYPES, 'Session type')
  const notes = cleanText(input.notes || '', 'Notes', { min: 0, max: 400 })

  if (studentId === userId) throw new HttpError(400, 'Choose another student.')
  const peer = getPublicUser(studentId)
  if (!peer) throw new HttpError(404, 'Student not found.')

  const actor = getPublicUser(userId)
  const id = uid('ses')
  const now = Date.now()

  db.prepare(`
    INSERT INTO learning_sessions (
      id, owner_id, student_id, skill, date, time, type, status, notes, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 'Upcoming', ?, ?, ?)
  `).run(id, userId, studentId, skill, date, time, type, notes, now, now)

  logActivity('SESSION', `${actor?.name || 'Student'} scheduled a ${skill} session with ${peer.name}`, actor?.name)
  return { id, ownerId: userId, studentId }
}

export function updateSession(userId, sessionId, input) {
  const row = db.prepare('SELECT * FROM learning_sessions WHERE id = ?').get(sessionId)
  if (!row) throw new HttpError(404, 'Learning session not found.')
  if (row.owner_id !== userId && row.student_id !== userId) {
    throw new HttpError(403, 'You are not authorized to modify this session.')
  }

  const skill = input.skill !== undefined ? cleanText(input.skill, 'Skill', { min: 2, max: 80 }) : row.skill
  const date = input.date !== undefined ? requireDate(input.date) : row.date
  const time = input.time !== undefined ? requireTime(input.time) : row.time
  const type = input.type !== undefined ? requireEnum(input.type, SESSION_TYPES, 'Session type') : row.type
  const status = input.status !== undefined ? requireEnum(input.status, SESSION_STATUSES, 'Session status') : row.status
  const notes = input.notes !== undefined ? cleanText(input.notes, 'Notes', { min: 0, max: 400 }) : row.notes

  db.prepare(`
    UPDATE learning_sessions
    SET skill = ?, date = ?, time = ?, type = ?, status = ?, notes = ?, updated_at = ?
    WHERE id = ?
  `).run(skill, date, time, type, status, notes, Date.now(), sessionId)

  const actor = getPublicUser(userId)
  logActivity('SESSION', `${actor?.name || 'Student'} updated session "${skill}" (${status})`, actor?.name)
  return { id: sessionId, ownerId: row.owner_id, studentId: row.student_id, status }
}
