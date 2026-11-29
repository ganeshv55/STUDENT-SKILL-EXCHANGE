import { db } from '../database/connection.js'
import { formatDate, uid } from '../utils/format.js'
import { cleanText, HttpError } from '../utils/validate.js'
import { logActivity } from './activityService.js'
import { getPublicUser } from './studentService.js'

export function listRequestsForUser(userId) {
  return db
    .prepare(`
      SELECT * FROM exchange_requests
      WHERE from_id = ? OR to_id = ?
      ORDER BY created_at DESC, rowid DESC
    `)
    .all(userId, userId)
    .map((row) => ({
      id: row.id,
      fromId: row.from_id,
      toId: row.to_id,
      offerSkill: row.offer_skill,
      wantSkill: row.want_skill,
      date: row.date,
      status: row.status === 'Pending' ? (row.to_id === userId ? 'Received' : 'Sent') : row.status,
      note: row.note,
    }))
}

export function sendRequest(userId, input) {
  const studentId = cleanText(input.studentId, 'Student', { min: 1, max: 64 })
  const offerSkill = cleanText(input.offerSkill, 'Offer skill', { min: 2, max: 80 })
  const wantSkill = cleanText(input.wantSkill, 'Want skill', { min: 2, max: 80 })
  const note = cleanText(input.note || 'I would like to exchange skills with you.', 'Note', {
    min: 0,
    max: 500,
  })

  if (studentId === userId) throw new HttpError(400, 'You cannot request an exchange with yourself.')
  const recipient = getPublicUser(studentId)
  if (!recipient) throw new HttpError(404, 'Student not found.')

  const sender = getPublicUser(userId)
  const id = uid('r')
  const now = Date.now()

  db.prepare(`
    INSERT INTO exchange_requests (
      id, from_id, to_id, offer_skill, want_skill, date, status, note, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, 'Pending', ?, ?, ?)
  `).run(id, userId, studentId, offerSkill, wantSkill, formatDate(), note, now, now)

  logActivity('REQUEST', `${sender?.name || 'Student'} sent an exchange request to ${recipient.name}`, sender?.name)
  return { id, fromId: userId, toId: studentId }
}

export function updateRequestStatus(userId, requestId, nextStatus) {
  if (!['Active', 'Rejected', 'Completed'].includes(nextStatus)) {
    throw new HttpError(400, 'Status must be Active, Rejected, or Completed.')
  }

  const row = db.prepare('SELECT * FROM exchange_requests WHERE id = ?').get(requestId)
  if (!row) throw new HttpError(404, 'Exchange request not found.')

  const isParticipant = row.from_id === userId || row.to_id === userId
  if (!isParticipant) {
    throw new HttpError(403, 'You are not authorized to modify this exchange request.')
  }

  if (nextStatus === 'Active' || nextStatus === 'Rejected') {
    if (row.to_id !== userId) {
      throw new HttpError(403, 'Only the recipient can accept or reject this request.')
    }
    if (row.status !== 'Pending') {
      throw new HttpError(400, 'Only pending requests can be accepted or rejected.')
    }
  } else if (nextStatus === 'Completed') {
    if (row.status !== 'Active') {
      throw new HttpError(400, 'Only active exchanges can be marked completed.')
    }
  }

  db.prepare('UPDATE exchange_requests SET status = ?, updated_at = ? WHERE id = ?').run(
    nextStatus,
    Date.now(),
    requestId,
  )

  const actor = getPublicUser(userId)
  logActivity('REQUEST', `${actor?.name || 'Student'} marked exchange request as ${nextStatus}`, actor?.name)
  return { id: requestId, fromId: row.from_id, toId: row.to_id, status: nextStatus }
}
