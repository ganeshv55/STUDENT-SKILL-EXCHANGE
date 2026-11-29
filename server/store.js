import { randomBytes } from 'node:crypto'
import { db, tx } from './db.js'
import { hashPassword, verifyPassword } from './passwords.js'
import { HttpError, cleanText, requireEnum } from './validate.js'

const CATEGORIES = ['Technical', 'Non-Technical']
const LEVELS = ['Beginner', 'Intermediate', 'Advanced']
const SESSION_TYPES = ['Online', 'Campus']

function uid(prefix) {
  return `${prefix}-${Date.now()}-${randomBytes(3).toString('hex')}`
}

function formatTime() {
  return new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
}

function formatDate() {
  return new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function skillsFor(userId) {
  const rows = db.prepare(`
    SELECT kind, name, category, level, description
    FROM skills WHERE user_id = ? ORDER BY sort_order, id
  `).all(userId)
  return {
    teachSkills: rows.filter((row) => row.kind === 'teach').map(publicSkill),
    learnSkills: rows.filter((row) => row.kind === 'learn').map(publicSkill),
  }
}

function publicSkill(row) {
  return {
    name: row.name,
    category: row.category,
    level: row.level,
    description: row.description || '',
  }
}

function displayRating(userId, fallback) {
  const row = db.prepare('SELECT AVG(rating) AS avg, COUNT(*) AS n FROM ratings WHERE student_id = ?').get(userId)
  if (!row.n) return Number(fallback || 0)
  return Math.round(Number(row.avg) * 10) / 10
}

function publicUser(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    college: row.college,
    course: row.course,
    year: row.year,
    about: row.about,
    availability: row.availability,
    availabilityTag: row.availability_tag,
    avatar: row.avatar,
    rating: displayRating(row.id, row.rating),
    online: Boolean(row.online),
    experience: row.experience,
    ...skillsFor(row.id),
  }
}

function getUserRow(id) {
  return db.prepare('SELECT * FROM users WHERE id = ?').get(id)
}

export function getState(userId) {
  const me = getUserRow(userId)
  if (!me) throw new HttpError(401, 'Sign in required.')

  const students = db.prepare('SELECT * FROM users WHERE id != ? ORDER BY name').all(userId).map(publicUser)

  const requests = db.prepare(`
    SELECT * FROM requests
    WHERE from_id = ? OR to_id = ?
    ORDER BY rowid DESC
  `).all(userId, userId).map((row) => ({
    id: row.id,
    fromId: row.from_id,
    toId: row.to_id,
    offerSkill: row.offer_skill,
    wantSkill: row.want_skill,
    date: row.date,
    status: row.status === 'Pending' ? (row.to_id === userId ? 'Received' : 'Sent') : row.status,
    note: row.note,
  }))

  const conversationIds = db.prepare(`
    SELECT conversation_id FROM conversation_members WHERE user_id = ?
  `).all(userId).map((row) => row.conversation_id)

  const conversations = conversationIds.map((id) => {
    const other = db.prepare(`
      SELECT user_id FROM conversation_members
      WHERE conversation_id = ? AND user_id != ?
    `).get(id, userId)
    const messages = db.prepare(`
      SELECT id, sender_id, text, time FROM messages
      WHERE conversation_id = ? ORDER BY rowid
    `).all(id)
    return {
      id,
      studentId: other?.user_id,
      unread: 0,
      messages: messages.map((message) => ({
        id: message.id,
        from: message.sender_id === userId ? 'me' : 'them',
        text: message.text,
        time: message.time,
      })),
    }
  }).sort((a, b) => (a.messages.at(-1)?.id < b.messages.at(-1)?.id ? 1 : -1))

  const sessions = db.prepare(`
    SELECT * FROM learning_sessions
    WHERE owner_id = ? OR student_id = ?
    ORDER BY rowid DESC
  `).all(userId, userId).map((row) => ({
    id: row.id,
    studentId: row.owner_id === userId ? row.student_id : row.owner_id,
    skill: row.skill,
    date: row.date,
    time: row.time,
    type: row.type,
    status: row.status,
  }))

  const ratings = db.prepare(`
    SELECT * FROM ratings WHERE author_id = ? ORDER BY rowid DESC
  `).all(userId).map((row) => ({
    id: row.id,
    studentId: row.student_id,
    rating: row.rating,
    feedback: row.feedback,
    date: row.date,
  }))

  return {
    user: publicUser(me),
    students,
    requests,
    conversations,
    sessions,
    ratings,
  }
}

function issueToken(userId) {
  const token = randomBytes(32).toString('hex')
  db.prepare('INSERT INTO auth_sessions (token, user_id, created_at) VALUES (?, ?, ?)').run(token, userId, Date.now())
  return token
}

export function login(email, password) {
  const row = db.prepare('SELECT * FROM users WHERE email = ?').get(String(email || '').trim().toLowerCase())
  if (!row || !verifyPassword(password, row.password_hash)) {
    throw new HttpError(401, 'Email or password does not match.')
  }
  const token = issueToken(row.id)
  return { token, ...getState(row.id) }
}

export function loginDemo() {
  const row = getUserRow('demo')
  if (!row) throw new HttpError(500, 'Demo account is missing.')
  const token = issueToken(row.id)
  return { token, ...getState(row.id) }
}

export function register(input) {
  const name = cleanText(input.name, 'Full name', { min: 2, max: 80 })
  const email = cleanText(input.email, 'Email', { min: 5, max: 120 }).toLowerCase()
  const password = String(input.password || '')
  const college = cleanText(input.college, 'College', { min: 2, max: 120 })
  const course = cleanText(input.course, 'Course', { min: 2, max: 40 })
  const year = cleanText(input.year, 'Year', { min: 2, max: 40 })
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, 'Enter a valid email address.')
  if (password.length < 4 || password.length > 100) throw new HttpError(400, 'Password must be at least 4 characters.')

  const id = uid('u')
  try {
    tx(() => {
      db.prepare(`
        INSERT INTO users (
          id, name, email, password_hash, college, course, year, about,
          availability, availability_tag, avatar, rating, online, experience
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 1, '')
      `).run(
        id,
        name,
        email,
        hashPassword(password),
        college,
        course,
        year,
        'New student ready to share skills and learn from peers.',
        'Flexible',
        'Flexible',
        name.charAt(0).toUpperCase(),
      )
      db.prepare(`
        INSERT INTO skills (user_id, kind, name, category, level, description, sort_order)
        VALUES (?, 'teach', 'Communication', 'Non-Technical', 'Beginner', 'Happy to practice together.', 0)
      `).run(id)
      db.prepare(`
        INSERT INTO skills (user_id, kind, name, category, level, description, sort_order)
        VALUES (?, 'learn', 'Python', 'Technical', 'Beginner', 'Want to start with the basics.', 0)
      `).run(id)
    })
  } catch (error) {
    if (String(error.message).includes('UNIQUE')) {
      throw new HttpError(409, 'An account with this email already exists.')
    }
    throw error
  }

  const token = issueToken(id)
  return { token, ...getState(id) }
}

export function logout(token) {
  if (token) db.prepare('DELETE FROM auth_sessions WHERE token = ?').run(token)
}

export function userIdForToken(token) {
  if (!token) return null
  const row = db.prepare('SELECT user_id FROM auth_sessions WHERE token = ?').get(token)
  return row?.user_id || null
}

function availabilityTag(text) {
  const value = text.toLowerCase()
  if (value.includes('weekend')) return 'Weekend'
  if (value.includes('evening')) return 'Evenings'
  return 'Flexible'
}

export function updateProfile(userId, input) {
  const name = cleanText(input.name, 'Name', { min: 2, max: 80 })
  const college = cleanText(input.college, 'College', { min: 2, max: 120 })
  const course = cleanText(input.course, 'Course', { min: 2, max: 40 })
  const year = cleanText(input.year, 'Year', { min: 2, max: 40 })
  const about = cleanText(input.about || '', 'About', { min: 0, max: 600 })
  const availability = cleanText(input.availability, 'Availability', { min: 2, max: 120 })
  db.prepare(`
    UPDATE users
    SET name = ?, college = ?, course = ?, year = ?, about = ?, availability = ?, availability_tag = ?, avatar = ?
    WHERE id = ?
  `).run(name, college, course, year, about, availability, availabilityTag(availability), name.charAt(0).toUpperCase(), userId)
  return getState(userId)
}

function skillPayload(input) {
  return {
    name: cleanText(input.name, 'Skill name', { min: 2, max: 60 }),
    category: requireEnum(input.category, CATEGORIES, 'Category'),
    level: requireEnum(input.level, LEVELS, 'Level'),
    description: cleanText(input.description || '', 'Description', { min: 0, max: 400 }),
  }
}

function skillAt(userId, kind, index) {
  if (!['teach', 'learn'].includes(kind)) throw new HttpError(400, 'Choose teach or learn.')
  if (!Number.isInteger(index) || index < 0) throw new HttpError(400, 'Skill could not be found.')
  const row = db.prepare(`
    SELECT id FROM skills WHERE user_id = ? AND kind = ? ORDER BY sort_order, id LIMIT 1 OFFSET ?
  `).get(userId, kind, index)
  if (!row) throw new HttpError(404, 'Skill could not be found.')
  return row.id
}

export function addSkill(userId, kind, input) {
  if (!['teach', 'learn'].includes(kind)) throw new HttpError(400, 'Choose teach or learn.')
  const skill = skillPayload(input)
  const max = db.prepare('SELECT COALESCE(MAX(sort_order), -1) AS n FROM skills WHERE user_id = ? AND kind = ?').get(userId, kind).n
  db.prepare(`
    INSERT INTO skills (user_id, kind, name, category, level, description, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(userId, kind, skill.name, skill.category, skill.level, skill.description, max + 1)
  return getState(userId)
}

export function updateSkill(userId, kind, index, input) {
  const id = skillAt(userId, kind, index)
  const skill = skillPayload(input)
  db.prepare('UPDATE skills SET name = ?, category = ?, level = ?, description = ? WHERE id = ?').run(
    skill.name,
    skill.category,
    skill.level,
    skill.description,
    id,
  )
  return getState(userId)
}

export function removeSkill(userId, kind, index) {
  const id = skillAt(userId, kind, index)
  db.prepare('DELETE FROM skills WHERE id = ? AND user_id = ?').run(id, userId)
  return getState(userId)
}

export function sendRequest(userId, input) {
  const studentId = cleanText(input.studentId, 'Student', { min: 1, max: 40 })
  const offerSkill = cleanText(input.offerSkill, 'Offer skill', { min: 2, max: 80 })
  const wantSkill = cleanText(input.wantSkill, 'Want skill', { min: 2, max: 80 })
  const note = cleanText(input.note || `I would like to exchange skills.`, 'Note', { min: 0, max: 500 })
  if (studentId === userId) throw new HttpError(400, 'You cannot request an exchange with yourself.')
  if (!getUserRow(studentId)) throw new HttpError(404, 'Student not found.')
  const id = uid('r')
  db.prepare(`
    INSERT INTO requests (id, from_id, to_id, offer_skill, want_skill, date, status, note)
    VALUES (?, ?, ?, ?, ?, ?, 'Pending', ?)
  `).run(id, userId, studentId, offerSkill, wantSkill, formatDate(), note)
  return getState(userId)
}

export function updateRequestStatus(userId, requestId, status) {
  if (!['Active', 'Rejected'].includes(status)) throw new HttpError(400, 'Status must be Active or Rejected.')
  const row = db.prepare('SELECT * FROM requests WHERE id = ?').get(requestId)
  if (!row) throw new HttpError(404, 'Request not found.')
  if (row.to_id !== userId) throw new HttpError(403, 'Only the student who received this request can respond.')
  if (row.status !== 'Pending') throw new HttpError(400, 'This request has already been answered.')
  db.prepare('UPDATE requests SET status = ? WHERE id = ?').run(status, requestId)
  return getState(userId)
}

export function startConversation(userId, studentId) {
  const otherId = cleanText(studentId, 'Student', { min: 1, max: 40 })
  if (otherId === userId) throw new HttpError(400, 'Choose another student.')
  if (!getUserRow(otherId)) throw new HttpError(404, 'Student not found.')

  const existing = db.prepare(`
    SELECT m1.conversation_id AS id
    FROM conversation_members m1
    JOIN conversation_members m2 ON m1.conversation_id = m2.conversation_id
    WHERE m1.user_id = ? AND m2.user_id = ?
  `).get(userId, otherId)
  if (existing) return { conversationId: existing.id, ...getState(userId) }

  const id = uid('c')
  tx(() => {
    db.prepare('INSERT INTO conversations (id) VALUES (?)').run(id)
    db.prepare('INSERT INTO conversation_members (conversation_id, user_id) VALUES (?, ?)').run(id, userId)
    db.prepare('INSERT INTO conversation_members (conversation_id, user_id) VALUES (?, ?)').run(id, otherId)
    db.prepare(`
      INSERT INTO messages (id, conversation_id, sender_id, text, time)
      VALUES (?, ?, ?, ?, ?)
    `).run(uid('m'), id, userId, 'Hi! I would like to discuss a skill exchange.', formatTime())
  })
  return { conversationId: id, ...getState(userId) }
}

export function sendMessage(userId, conversationId, text) {
  const body = cleanText(text, 'Message', { min: 1, max: 1000 })
  const member = db.prepare(`
    SELECT 1 AS ok FROM conversation_members WHERE conversation_id = ? AND user_id = ?
  `).get(conversationId, userId)
  if (!member) throw new HttpError(404, 'Conversation not found.')
  db.prepare(`
    INSERT INTO messages (id, conversation_id, sender_id, text, time)
    VALUES (?, ?, ?, ?, ?)
  `).run(uid('m'), conversationId, userId, body, formatTime())
  return getState(userId)
}

export function addSession(userId, input) {
  const studentId = cleanText(input.studentId, 'Student', { min: 1, max: 40 })
  const skill = cleanText(input.skill, 'Skill', { min: 2, max: 80 })
  const date = cleanText(input.date, 'Date', { min: 10, max: 10 })
  const time = cleanText(input.time, 'Time', { min: 4, max: 8 })
  const type = requireEnum(input.type, SESSION_TYPES, 'Session type')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new HttpError(400, 'Choose a valid date.')
  if (!/^\d{2}:\d{2}$/.test(time)) throw new HttpError(400, 'Choose a valid time.')
  if (studentId === userId) throw new HttpError(400, 'Choose another student.')
  if (!getUserRow(studentId)) throw new HttpError(404, 'Student not found.')
  db.prepare(`
    INSERT INTO learning_sessions (id, owner_id, student_id, skill, date, time, type, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'Upcoming')
  `).run(uid('ses'), userId, studentId, skill, date, time, type)
  return getState(userId)
}

export function addRating(userId, input) {
  const studentId = cleanText(input.studentId, 'Student', { min: 1, max: 40 })
  const rating = Number(input.rating)
  const feedback = cleanText(input.feedback, 'Feedback', { min: 2, max: 1000 })
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new HttpError(400, 'Rating must be from 1 to 5.')
  if (studentId === userId) throw new HttpError(400, 'You cannot rate yourself.')
  if (!getUserRow(studentId)) throw new HttpError(404, 'Student not found.')
  db.prepare(`
    INSERT INTO ratings (id, author_id, student_id, rating, feedback, date)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(uid('rt'), userId, studentId, rating, feedback, formatDate())
  return getState(userId)
}
