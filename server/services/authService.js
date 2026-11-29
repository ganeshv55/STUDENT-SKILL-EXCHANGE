import { randomBytes } from 'node:crypto'
import { SESSION_TTL_MS } from '../config/env.js'
import { db, tx } from '../database/connection.js'
import { ensureSkillCatalogEntry } from '../database/seed.js'
import { hashPassword, verifyPassword } from '../utils/passwords.js'
import { cleanText, HttpError, requireEmail } from '../utils/validate.js'
import { logActivity } from './activityService.js'
import { getPublicUser } from './studentService.js'

function issueSession(userId, meta = {}) {
  const token = randomBytes(32).toString('hex')
  const now = Date.now()
  const expiresAt = now + SESSION_TTL_MS

  db.prepare('DELETE FROM auth_sessions WHERE expires_at < ?').run(now)
  db.prepare(`
    INSERT INTO auth_sessions (token, user_id, user_agent, ip_address, expires_at, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    token,
    userId,
    String(meta.userAgent || '').slice(0, 200),
    String(meta.ip || '').slice(0, 64),
    expiresAt,
    now,
  )
  return token
}

export function userIdForToken(token) {
  if (!token) return null
  const row = db
    .prepare('SELECT user_id, expires_at FROM auth_sessions WHERE token = ?')
    .get(token)
  if (!row) return null
  if (row.expires_at < Date.now()) {
    db.prepare('DELETE FROM auth_sessions WHERE token = ?').run(token)
    return null
  }
  return row.user_id
}

export function login(emailInput, passwordInput, meta = {}) {
  const email = requireEmail(emailInput)
  const password = String(passwordInput || '')
  const row = db.prepare('SELECT id, name, password_hash FROM users WHERE email = ?').get(email)
  if (!row || !verifyPassword(password, row.password_hash)) {
    throw new HttpError(401, 'Email or password does not match.')
  }
  const token = issueSession(row.id, meta)
  logActivity('AUTH', `${row.name} signed in`, row.name)
  return { token, userId: row.id }
}

export function loginDemo(meta = {}) {
  const row = db.prepare("SELECT id, name FROM users WHERE id = 'demo'").get()
  if (!row) throw new HttpError(500, 'Demo account is missing.')
  const token = issueSession(row.id, meta)
  logActivity('AUTH', `${row.name} signed in (demo account)`, row.name)
  return { token, userId: row.id }
}

export function register(input, meta = {}) {
  const name = cleanText(input.name, 'Full name', { min: 2, max: 80 })
  const email = requireEmail(input.email)
  const password = String(input.password || '')
  const college = cleanText(input.college, 'College', { min: 2, max: 120 })
  const course = cleanText(input.course, 'Course', { min: 2, max: 40 })
  const year = cleanText(input.year, 'Year', { min: 2, max: 40 })

  if (password.length < 4 || password.length > 100) {
    throw new HttpError(400, 'Password must be between 4 and 100 characters.')
  }

  const id = `u-${Date.now()}-${randomBytes(3).toString('hex')}`
  const now = Date.now()

  try {
    tx(() => {
      db.prepare(`
        INSERT INTO users (id, name, email, password_hash, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(id, name, email, hashPassword(password), now, now)

      db.prepare(`
        INSERT INTO student_profiles (
          user_id, college, course, year, about, availability,
          availability_tag, avatar, base_rating, online, experience, updated_at
        ) VALUES (?, ?, ?, ?, ?, 'Flexible', 'Flexible', ?, 0, 1, '', ?)
      `).run(
        id,
        college,
        course,
        year,
        'New student ready to share skills and learn from peers.',
        name.charAt(0).toUpperCase(),
        now,
      )

      const teachId = ensureSkillCatalogEntry('Communication', 'Non-Technical')
      const learnId = ensureSkillCatalogEntry('Python', 'Technical')

      db.prepare(`
        INSERT INTO student_teaching_skills (user_id, skill_id, level, description, sort_order)
        VALUES (?, ?, 'Beginner', 'Happy to practice together.', 0)
      `).run(id, teachId)

      db.prepare(`
        INSERT INTO student_learning_interests (user_id, skill_id, level, description, sort_order)
        VALUES (?, ?, 'Beginner', 'Want to start with the basics.', 0)
      `).run(id, learnId)
    })
  } catch (error) {
    if (String(error.message).includes('UNIQUE')) {
      throw new HttpError(409, 'An account with this email already exists.')
    }
    throw error
  }

  const token = issueSession(id, meta)
  const user = getPublicUser(id, { includeEmail: true })
  logActivity('AUTH', `${user.name} created a new student account`, user.name)
  return { token, userId: id }
}

export function logout(token) {
  if (!token) return
  const row = db
    .prepare(`
      SELECT u.name FROM auth_sessions s
      JOIN users u ON u.id = s.user_id
      WHERE s.token = ?
    `)
    .get(token)
  db.prepare('DELETE FROM auth_sessions WHERE token = ?').run(token)
  if (row) logActivity('AUTH', `${row.name} signed out`, row.name)
}
