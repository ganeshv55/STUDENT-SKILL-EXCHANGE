import { db, tx } from '../database/connection.js'
import { formatTime, uid } from '../utils/format.js'
import { cleanText, HttpError } from '../utils/validate.js'
import { logActivity } from './activityService.js'
import { getPublicUser } from './studentService.js'

export function listConversationsForUser(userId) {
  const convRows = db
    .prepare(`
      SELECT c.id, cm.unread_count AS unread, c.updated_at
      FROM conversations c
      JOIN conversation_members cm ON cm.conversation_id = c.id
      WHERE cm.user_id = ?
      ORDER BY c.updated_at DESC
    `)
    .all(userId)

  return convRows.map((conv) => {
    const other = db
      .prepare(`
        SELECT user_id FROM conversation_members
        WHERE conversation_id = ? AND user_id != ?
      `)
      .get(conv.id, userId)

    const messages = db
      .prepare(`
        SELECT id, sender_id AS senderId, text, time, created_at AS createdAt
        FROM messages
        WHERE conversation_id = ?
        ORDER BY created_at ASC, rowid ASC
      `)
      .all(conv.id)
      .map((msg) => ({
        id: msg.id,
        from: msg.senderId === userId ? 'me' : 'them',
        senderId: msg.senderId,
        text: msg.text,
        time: msg.time,
        createdAt: msg.createdAt,
      }))

    return {
      id: conv.id,
      studentId: other?.user_id,
      unread: conv.unread || 0,
      messages,
    }
  })
}

export function startConversation(userId, studentIdInput) {
  const otherId = cleanText(studentIdInput, 'Student', { min: 1, max: 64 })
  if (otherId === userId) throw new HttpError(400, 'Choose another student to chat with.')
  const peer = getPublicUser(otherId)
  if (!peer) throw new HttpError(404, 'Student not found.')

  const existing = db
    .prepare(`
      SELECT m1.conversation_id AS id
      FROM conversation_members m1
      JOIN conversation_members m2 ON m1.conversation_id = m2.conversation_id
      WHERE m1.user_id = ? AND m2.user_id = ?
    `)
    .get(userId, otherId)

  if (existing) return { conversationId: existing.id, created: false, otherId }

  const id = uid('c')
  const now = Date.now()
  const sender = getPublicUser(userId)

  tx(() => {
    db.prepare('INSERT INTO conversations (id, created_at, updated_at) VALUES (?, ?, ?)').run(id, now, now)
    db.prepare(`
      INSERT INTO conversation_members (conversation_id, user_id, unread_count, last_read_at)
      VALUES (?, ?, 0, ?)
    `).run(id, userId, now)
    db.prepare(`
      INSERT INTO conversation_members (conversation_id, user_id, unread_count, last_read_at)
      VALUES (?, ?, 1, 0)
    `).run(id, otherId)
    db.prepare(`
      INSERT INTO messages (id, conversation_id, sender_id, text, time, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(uid('m'), id, userId, 'Hi! I would like to discuss a skill exchange.', formatTime(), now)
  })

  logActivity('MESSAGE', `${sender?.name || 'Student'} started a conversation with ${peer.name}`, sender?.name)
  return { conversationId: id, created: true, otherId }
}

export function sendMessage(userId, conversationId, textInput) {
  const body = cleanText(textInput, 'Message', { min: 1, max: 1000 })
  const members = db
    .prepare('SELECT user_id FROM conversation_members WHERE conversation_id = ?')
    .all(conversationId)
    .map((r) => r.user_id)

  if (!members.includes(userId)) {
    throw new HttpError(404, 'Conversation not found.')
  }

  const now = Date.now()
  const msgId = uid('m')
  const timeLabel = formatTime()
  const sender = getPublicUser(userId)

  tx(() => {
    db.prepare(`
      INSERT INTO messages (id, conversation_id, sender_id, text, time, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(msgId, conversationId, userId, body, timeLabel, now)

    db.prepare('UPDATE conversations SET updated_at = ? WHERE id = ?').run(now, conversationId)
    db.prepare(`
      UPDATE conversation_members
      SET unread_count = 0, last_read_at = ?
      WHERE conversation_id = ? AND user_id = ?
    `).run(now, conversationId, userId)
    db.prepare(`
      UPDATE conversation_members
      SET unread_count = unread_count + 1
      WHERE conversation_id = ? AND user_id != ?
    `).run(conversationId, userId)
  })

  logActivity('MESSAGE', `${sender?.name || 'Student'} sent a chat message`, sender?.name)
  return {
    conversationId,
    members,
    message: {
      id: msgId,
      senderId: userId,
      text: body,
      time: timeLabel,
      createdAt: now,
    },
  }
}

export function markConversationRead(userId, conversationId) {
  const member = db
    .prepare('SELECT 1 AS ok FROM conversation_members WHERE conversation_id = ? AND user_id = ?')
    .get(conversationId, userId)
  if (!member) throw new HttpError(404, 'Conversation not found.')

  db.prepare(`
    UPDATE conversation_members
    SET unread_count = 0, last_read_at = ?
    WHERE conversation_id = ? AND user_id = ?
  `).run(Date.now(), conversationId, userId)
}
