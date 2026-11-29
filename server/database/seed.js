import { db, tx } from './connection.js'
import { hashPassword } from '../utils/passwords.js'
import { skillCatalog } from '../../src/data/skills.js'
import { demoUser, students } from '../../src/data/students.js'
import {
  initialConversations,
  initialRatings,
  initialRequests,
  initialSessions,
} from '../../src/data/messages.js'

function canonicalStatus(status) {
  if (status === 'Received' || status === 'Sent') return 'Pending'
  return status
}

export function ensureSkillCatalogEntry(name, category = 'Technical') {
  const trimmed = String(name || '').trim()
  const existing = db.prepare('SELECT id, name, category FROM skills WHERE name = ? COLLATE NOCASE').get(trimmed)
  if (existing) return existing.id

  const info = db
    .prepare('INSERT INTO skills (name, category) VALUES (?, ?)')
    .run(trimmed, category)
  return Number(info.lastInsertRowid)
}

function insertSeedUser(person, password, index) {
  const now = Date.now() - (20 - index) * 60_000
  db.prepare(`
    INSERT INTO users (id, name, email, password_hash, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(person.id, person.name, person.email.toLowerCase(), hashPassword(password), now, now)

  db.prepare(`
    INSERT INTO student_profiles (
      user_id, college, course, year, about, availability,
      availability_tag, avatar, base_rating, online, experience, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    person.id,
    person.college,
    person.course,
    person.year,
    person.about || '',
    person.availability || 'Flexible',
    person.availabilityTag || 'Flexible',
    person.avatar || person.name.trim().charAt(0).toUpperCase(),
    Number(person.rating || 0),
    person.online ? 1 : 0,
    person.experience || '',
    now,
  )

  ;(person.teachSkills || []).forEach((skill, sortOrder) => {
    const skillId = ensureSkillCatalogEntry(skill.name, skill.category || 'Technical')
    db.prepare(`
      INSERT INTO student_teaching_skills (user_id, skill_id, level, description, sort_order)
      VALUES (?, ?, ?, ?, ?)
    `).run(person.id, skillId, skill.level || 'Beginner', skill.description || '', sortOrder)
  })

  ;(person.learnSkills || []).forEach((skill, sortOrder) => {
    const skillId = ensureSkillCatalogEntry(skill.name, skill.category || 'Technical')
    db.prepare(`
      INSERT INTO student_learning_interests (user_id, skill_id, level, description, sort_order)
      VALUES (?, ?, ?, ?, ?)
    `).run(person.id, skillId, skill.level || 'Beginner', skill.description || '', sortOrder)
  })
}

/**
 * Populate initial catalog and demo/peer data ONLY if the users table is empty.
 * Never overwrites or resets existing user data across restarts.
 */
export function seedDatabaseIfEmpty() {
  const { n } = db.prepare('SELECT COUNT(*) AS n FROM users').get()
  if (n > 0) return false

  tx(() => {
    skillCatalog.forEach((item) => {
      ensureSkillCatalogEntry(item.name, item.category)
    })

    insertSeedUser(demoUser, demoUser.password || 'demo123', 0)

    const baseTime = Date.now() - 3600_000
    initialRequests.forEach((req, idx) => {
      db.prepare(`
        INSERT INTO exchange_requests (
          id, from_id, to_id, offer_skill, want_skill, date, status, note, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        req.id,
        req.fromId,
        req.toId,
        req.offerSkill,
        req.wantSkill,
        req.date,
        canonicalStatus(req.status),
        req.note || '',
        baseTime + idx * 1000,
        baseTime + idx * 1000,
      )
    })

    initialConversations.forEach((conv, cIdx) => {
      const convTime = baseTime + cIdx * 10_000
      db.prepare('INSERT INTO conversations (id, created_at, updated_at) VALUES (?, ?, ?)').run(
        conv.id,
        convTime,
        convTime,
      )
      db.prepare(`
        INSERT INTO conversation_members (conversation_id, user_id, unread_count, last_read_at)
        VALUES (?, ?, ?, ?)
      `).run(conv.id, 'demo', conv.unread || 0, convTime)
      db.prepare(`
        INSERT INTO conversation_members (conversation_id, user_id, unread_count, last_read_at)
        VALUES (?, ?, 0, ?)
      `).run(conv.id, conv.studentId, convTime)

      conv.messages.forEach((msg, mIdx) => {
        const msgTime = convTime + (mIdx + 1) * 1000
        db.prepare(`
          INSERT INTO messages (id, conversation_id, sender_id, text, time, created_at)
          VALUES (?, ?, ?, ?, ?, ?)
        `).run(
          msg.id,
          conv.id,
          msg.from === 'me' ? 'demo' : conv.studentId,
          msg.text,
          msg.time,
          msgTime,
        )
        db.prepare('UPDATE conversations SET updated_at = ? WHERE id = ?').run(msgTime, conv.id)
      })
    })

    initialSessions.forEach((sess, idx) => {
      db.prepare(`
        INSERT INTO learning_sessions (
          id, owner_id, student_id, skill, date, time, type, status, notes, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, '', ?, ?)
      `).run(
        sess.id,
        'demo',
        sess.studentId,
        sess.skill,
        sess.date,
        sess.time,
        sess.type,
        sess.status,
        baseTime + idx * 1000,
        baseTime + idx * 1000,
      )
    })

    initialRatings.forEach((rt, idx) => {
      db.prepare(`
        INSERT INTO ratings (id, author_id, student_id, rating, feedback, date, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(rt.id, 'demo', rt.studentId, rt.rating, rt.feedback, rt.date, baseTime + idx * 1000)
    })

    db.prepare(`
      INSERT INTO activity_logs (event_type, summary, actor_name, created_at)
      VALUES ('SYSTEM', 'Initialized SQLite database with seed campus peers', 'Server', ?)
    `).run(Date.now())
  })

  return true
}
