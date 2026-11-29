import { db, tx } from '../database/connection.js'
import { ensureSkillCatalogEntry } from '../database/seed.js'
import { cleanText, HttpError, requireEnum } from '../utils/validate.js'
import { logActivity } from './activityService.js'
import { getPublicUser } from './studentService.js'

const CATEGORIES = ['Technical', 'Non-Technical']
const LEVELS = ['Beginner', 'Intermediate', 'Advanced']

function tableForKind(kind) {
  if (kind === 'teach') return 'student_teaching_skills'
  if (kind === 'learn') return 'student_learning_interests'
  throw new HttpError(400, 'Skill type must be teach or learn.')
}

function parseSkillInput(input) {
  return {
    name: cleanText(input?.name, 'Skill name', { min: 2, max: 60 }),
    category: requireEnum(input?.category, CATEGORIES, 'Category'),
    level: requireEnum(input?.level, LEVELS, 'Level'),
    description: cleanText(input?.description || '', 'Description', { min: 0, max: 400 }),
  }
}

function skillRowAtIndex(userId, table, index) {
  if (!Number.isInteger(index) || index < 0) {
    throw new HttpError(400, 'Skill index is invalid.')
  }
  const row = db
    .prepare(`SELECT id FROM ${table} WHERE user_id = ? ORDER BY sort_order, id LIMIT 1 OFFSET ?`)
    .get(userId, index)
  if (!row) throw new HttpError(404, 'Skill could not be found.')
  return row.id
}

export function listSkillCatalog() {
  return db.prepare('SELECT id, name, category FROM skills ORDER BY name').all()
}

export function addSkill(userId, kind, input) {
  const table = tableForKind(kind)
  const payload = parseSkillInput(input)
  const actor = getPublicUser(userId)

  tx(() => {
    const skillId = ensureSkillCatalogEntry(payload.name, payload.category)
    const maxOrder = db
      .prepare(`SELECT COALESCE(MAX(sort_order), -1) AS n FROM ${table} WHERE user_id = ?`)
      .get(userId).n

    db.prepare(`
      INSERT INTO ${table} (user_id, skill_id, level, description, sort_order)
      VALUES (?, ?, ?, ?, ?)
    `).run(userId, skillId, payload.level, payload.description, maxOrder + 1)
  })

  logActivity('SKILL', `${actor?.name || 'Student'} added ${kind} skill "${payload.name}"`, actor?.name)
}

export function updateSkill(userId, kind, index, input) {
  const table = tableForKind(kind)
  const rowId = skillRowAtIndex(userId, table, Number(index))
  const payload = parseSkillInput(input)
  const actor = getPublicUser(userId)

  tx(() => {
    const skillId = ensureSkillCatalogEntry(payload.name, payload.category)
    db.prepare(`
      UPDATE ${table}
      SET skill_id = ?, level = ?, description = ?
      WHERE id = ? AND user_id = ?
    `).run(skillId, payload.level, payload.description, rowId, userId)
  })

  logActivity('SKILL', `${actor?.name || 'Student'} updated ${kind} skill "${payload.name}"`, actor?.name)
}

export function removeSkill(userId, kind, index) {
  const table = tableForKind(kind)
  const rowId = skillRowAtIndex(userId, table, Number(index))
  const actor = getPublicUser(userId)

  db.prepare(`DELETE FROM ${table} WHERE id = ? AND user_id = ?`).run(rowId, userId)
  logActivity('SKILL', `${actor?.name || 'Student'} removed a ${kind} skill`, actor?.name)
}
