import { db } from '../database/connection.js'

export function logActivity(eventType, summary, actorName = 'System') {
  try {
    db.prepare(`
      INSERT INTO activity_logs (event_type, summary, actor_name, created_at)
      VALUES (?, ?, ?, ?)
    `).run(eventType, summary, actorName, Date.now())

    // Keep log bounded to recent 200 entries
    db.prepare(`
      DELETE FROM activity_logs
      WHERE id NOT IN (SELECT id FROM activity_logs ORDER BY id DESC LIMIT 200)
    `).run()
  } catch {
    // Non-fatal if logging fails during shutdown
  }
}

export function getRecentActivity(limit = 20) {
  return db
    .prepare(`
      SELECT id, event_type AS eventType, summary, actor_name AS actorName, created_at AS createdAt
      FROM activity_logs
      ORDER BY id DESC
      LIMIT ?
    `)
    .all(limit)
}
