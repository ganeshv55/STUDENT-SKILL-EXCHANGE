import { db } from '../database/connection.js'
import { availabilityTag } from '../utils/format.js'
import { cleanText, HttpError } from '../utils/validate.js'
import { logActivity } from './activityService.js'
import { computeMatch, matchReasons } from './matchService.js'

const USER_PROFILE_SQL = `
  SELECT
    u.id,
    u.name,
    u.email,
    p.college,
    p.course,
    p.year,
    p.about,
    p.availability,
    p.availability_tag AS availabilityTag,
    p.avatar,
    p.base_rating AS baseRating,
    p.online,
    p.experience
  FROM users u
  JOIN student_profiles p ON p.user_id = u.id
`

function getSkillsForUser(userId) {
  const teachSkills = db
    .prepare(`
      SELECT st.id, s.name, s.category, st.level, st.description
      FROM student_teaching_skills st
      JOIN skills s ON s.id = st.skill_id
      WHERE st.user_id = ?
      ORDER BY st.sort_order, st.id
    `)
    .all(userId)

  const learnSkills = db
    .prepare(`
      SELECT sl.id, s.name, s.category, sl.level, sl.description
      FROM student_learning_interests sl
      JOIN skills s ON s.id = sl.skill_id
      WHERE sl.user_id = ?
      ORDER BY sl.sort_order, sl.id
    `)
    .all(userId)

  return { teachSkills, learnSkills }
}

function getComputedRating(userId, baseRating) {
  const row = db
    .prepare('SELECT AVG(rating) AS avg, COUNT(*) AS n FROM ratings WHERE student_id = ?')
    .get(userId)
  if (!row || !row.n) return Number(baseRating || 0)
  return Math.round(Number(row.avg) * 10) / 10
}

export function formatUser(row, { includeEmail = false, onlineOverride } = {}) {
  if (!row) return null
  const { teachSkills, learnSkills } = getSkillsForUser(row.id)
  const isOnline = typeof onlineOverride === 'boolean' ? onlineOverride : Boolean(row.online)
  const user = {
    id: row.id,
    name: row.name,
    college: row.college,
    course: row.course,
    year: row.year,
    about: row.about,
    availability: row.availability,
    availabilityTag: row.availabilityTag,
    avatar: row.avatar,
    rating: getComputedRating(row.id, row.baseRating),
    online: isOnline,
    experience: row.experience,
    teachSkills,
    learnSkills,
  }
  if (includeEmail) user.email = row.email
  return user
}

export function getUserRowById(userId) {
  return db.prepare(`${USER_PROFILE_SQL} WHERE u.id = ?`).get(userId)
}

export function getPublicUser(userId, options = {}) {
  const row = getUserRowById(userId)
  return formatUser(row, options)
}

export function listPeersForUser(userId, onlineUserIds = null) {
  const rows = db.prepare(`${USER_PROFILE_SQL} WHERE u.id != ? ORDER BY u.name`).all(userId)
  return rows.map((row) =>
    formatUser(row, {
      includeEmail: false,
      onlineOverride: onlineUserIds ? onlineUserIds.has(row.id) || Boolean(row.online) : undefined,
    }),
  )
}

export function discoverPeers(userId, { q = '', category = 'All', availability = 'All', level = 'All' } = {}, onlineUserIds = null) {
  const me = getPublicUser(userId, { includeEmail: true })
  if (!me) throw new HttpError(401, 'Sign in required.')

  const peers = listPeersForUser(userId, onlineUserIds)
  const needle = String(q || '').trim().toLowerCase()

  return peers
    .filter((student) => {
      if (needle) {
        const hay = [
          student.name,
          student.college,
          student.course,
          ...student.teachSkills.map((s) => s.name),
          ...student.learnSkills.map((s) => s.name),
        ]
          .join(' ')
          .toLowerCase()
        if (!hay.includes(needle)) return false
      }
      if (category !== 'All' && !student.teachSkills.some((s) => s.category === category)) {
        return false
      }
      if (availability !== 'All' && student.availabilityTag !== availability) {
        return false
      }
      if (level !== 'All' && !student.teachSkills.some((s) => s.level === level)) {
        return false
      }
      return true
    })
    .map((student) => ({
      ...student,
      match: computeMatch(me, student),
      reasons: matchReasons(me, student),
    }))
    .sort((a, b) => b.match - a.match)
}

export function updateProfile(userId, input) {
  const current = getUserRowById(userId)
  if (!current) throw new HttpError(404, 'Student profile not found.')

  const name = cleanText(input.name, 'Name', { min: 2, max: 80 })
  const college = cleanText(input.college, 'College', { min: 2, max: 120 })
  const course = cleanText(input.course, 'Course', { min: 2, max: 40 })
  const year = cleanText(input.year, 'Year', { min: 2, max: 40 })
  const about = cleanText(input.about || '', 'About', { min: 0, max: 600 })
  const availability = cleanText(input.availability, 'Availability', { min: 2, max: 120 })
  const experience =
    input.experience !== undefined
      ? cleanText(input.experience, 'Experience', { min: 0, max: 600 })
      : current.experience
  const now = Date.now()

  db.prepare('UPDATE users SET name = ?, updated_at = ? WHERE id = ?').run(name, now, userId)
  db.prepare(`
    UPDATE student_profiles
    SET college = ?, course = ?, year = ?, about = ?, availability = ?,
        availability_tag = ?, avatar = ?, experience = ?, updated_at = ?
    WHERE user_id = ?
  `).run(
    college,
    course,
    year,
    about,
    availability,
    availabilityTag(availability),
    name.charAt(0).toUpperCase(),
    experience,
    now,
    userId,
  )

  logActivity('PROFILE', `${name} updated their student profile`, name)
  return getPublicUser(userId, { includeEmail: true })
}

export function setOnlineStatus(userId, online) {
  db.prepare('UPDATE student_profiles SET online = ?, updated_at = ? WHERE user_id = ?').run(
    online ? 1 : 0,
    Date.now(),
    userId,
  )
}
