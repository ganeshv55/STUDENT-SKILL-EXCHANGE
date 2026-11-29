import fs from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { fileURLToPath } from 'node:url'
import { demoUser, students } from '../src/data/students.js'
import {
  initialConversations,
  initialRatings,
  initialRequests,
  initialSessions,
} from '../src/data/messages.js'
import { hashPassword } from './passwords.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const dataDir = path.join(__dirname, 'data')
fs.mkdirSync(dataDir, { recursive: true })

const dbPath = process.env.DB_PATH || path.join(dataDir, 'skill-exchange.db')
export const db = new DatabaseSync(dbPath)

db.exec('PRAGMA journal_mode = WAL')
db.exec('PRAGMA foreign_keys = ON')

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    college TEXT NOT NULL,
    course TEXT NOT NULL,
    year TEXT NOT NULL,
    about TEXT NOT NULL DEFAULT '',
    availability TEXT NOT NULL DEFAULT 'Flexible',
    availability_tag TEXT NOT NULL DEFAULT 'Flexible',
    avatar TEXT NOT NULL,
    rating REAL NOT NULL DEFAULT 0,
    online INTEGER NOT NULL DEFAULT 1,
    experience TEXT NOT NULL DEFAULT ''
  );

  CREATE TABLE IF NOT EXISTS skills (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL,
    kind TEXT NOT NULL,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    level TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 0,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS requests (
    id TEXT PRIMARY KEY,
    from_id TEXT NOT NULL,
    to_id TEXT NOT NULL,
    offer_skill TEXT NOT NULL,
    want_skill TEXT NOT NULL,
    date TEXT NOT NULL,
    status TEXT NOT NULL,
    note TEXT NOT NULL DEFAULT '',
    FOREIGN KEY (from_id) REFERENCES users(id),
    FOREIGN KEY (to_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS conversations (
    id TEXT PRIMARY KEY
  );

  CREATE TABLE IF NOT EXISTS conversation_members (
    conversation_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    PRIMARY KEY (conversation_id, user_id),
    FOREIGN KEY (conversation_id) REFERENCES conversations(id),
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS messages (
    id TEXT PRIMARY KEY,
    conversation_id TEXT NOT NULL,
    sender_id TEXT NOT NULL,
    text TEXT NOT NULL,
    time TEXT NOT NULL,
    FOREIGN KEY (conversation_id) REFERENCES conversations(id),
    FOREIGN KEY (sender_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS learning_sessions (
    id TEXT PRIMARY KEY,
    owner_id TEXT NOT NULL,
    student_id TEXT NOT NULL,
    skill TEXT NOT NULL,
    date TEXT NOT NULL,
    time TEXT NOT NULL,
    type TEXT NOT NULL,
    status TEXT NOT NULL,
    FOREIGN KEY (owner_id) REFERENCES users(id),
    FOREIGN KEY (student_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS ratings (
    id TEXT PRIMARY KEY,
    author_id TEXT NOT NULL,
    student_id TEXT NOT NULL,
    rating INTEGER NOT NULL,
    feedback TEXT NOT NULL,
    date TEXT NOT NULL,
    FOREIGN KEY (author_id) REFERENCES users(id),
    FOREIGN KEY (student_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS auth_sessions (
    token TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );
`)

function canonicalStatus(status) {
  if (status === 'Received' || status === 'Sent') return 'Pending'
  return status
}

function insertUser(person, password) {
  db.prepare(`
    INSERT INTO users (
      id, name, email, password_hash, college, course, year, about,
      availability, availability_tag, avatar, rating, online, experience
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    person.id,
    person.name,
    person.email.toLowerCase(),
    hashPassword(password),
    person.college,
    person.course,
    person.year,
    person.about || '',
    person.availability || 'Flexible',
    person.availabilityTag || 'Flexible',
    person.avatar || person.name.trim().charAt(0).toUpperCase(),
    person.rating || 0,
    person.online === false ? 0 : 1,
    person.experience || '',
  )

  ;['teachSkills', 'learnSkills'].forEach((key) => {
    const kind = key === 'teachSkills' ? 'teach' : 'learn'
    ;(person[key] || []).forEach((skill, index) => {
      db.prepare(`
        INSERT INTO skills (user_id, kind, name, category, level, description, sort_order)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(
        person.id,
        kind,
        skill.name,
        skill.category,
        skill.level,
        skill.description || '',
        index,
      )
    })
  })
}

function seed() {
  const count = db.prepare('SELECT COUNT(*) AS n FROM users').get().n
  if (count > 0) return

  db.exec('BEGIN IMMEDIATE')
  try {
    insertUser(demoUser, demoUser.password || 'demo123')
    students.forEach((student) => insertUser(student, 'demo123'))

    initialRequests.forEach((request) => {
      db.prepare(`
        INSERT INTO requests (id, from_id, to_id, offer_skill, want_skill, date, status, note)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        request.id,
        request.fromId,
        request.toId,
        request.offerSkill,
        request.wantSkill,
        request.date,
        canonicalStatus(request.status),
        request.note || '',
      )
    })

    initialConversations.forEach((conversation) => {
      db.prepare('INSERT INTO conversations (id) VALUES (?)').run(conversation.id)
      db.prepare('INSERT INTO conversation_members (conversation_id, user_id) VALUES (?, ?)').run(conversation.id, 'demo')
      db.prepare('INSERT INTO conversation_members (conversation_id, user_id) VALUES (?, ?)').run(conversation.id, conversation.studentId)
      conversation.messages.forEach((message) => {
        db.prepare(`
          INSERT INTO messages (id, conversation_id, sender_id, text, time)
          VALUES (?, ?, ?, ?, ?)
        `).run(
          message.id,
          conversation.id,
          message.from === 'me' ? 'demo' : conversation.studentId,
          message.text,
          message.time,
        )
      })
    })

    initialSessions.forEach((session) => {
      db.prepare(`
        INSERT INTO learning_sessions (id, owner_id, student_id, skill, date, time, type, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(session.id, 'demo', session.studentId, session.skill, session.date, session.time, session.type, session.status)
    })

    initialRatings.forEach((rating) => {
      db.prepare(`
        INSERT INTO ratings (id, author_id, student_id, rating, feedback, date)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(rating.id, 'demo', rating.studentId, rating.rating, rating.feedback, rating.date)
    })

    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

seed()

export function tx(fn) {
  db.exec('BEGIN IMMEDIATE')
  try {
    const result = fn()
    db.exec('COMMIT')
    return result
  } catch (error) {
    try {
      db.exec('ROLLBACK')
    } catch {
      // already rolled back
    }
    throw error
  }
}
