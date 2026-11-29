import fs from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { DB_PATH } from '../config/env.js'

fs.mkdirSync(path.dirname(DB_PATH), { recursive: true })

export const db = new DatabaseSync(DB_PATH)

db.exec('PRAGMA journal_mode = WAL')
db.exec('PRAGMA foreign_keys = ON')
db.exec('PRAGMA busy_timeout = 5000')
db.exec('PRAGMA synchronous = NORMAL')

let closed = false

/**
 * Execute a synchronous SQLite transaction safely using BEGIN IMMEDIATE
 * so concurrent requests serialize cleanly without SQLITE_BUSY races.
 */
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

export function checkDatabaseHealth() {
  try {
    const row = db.prepare('SELECT 1 AS ok').get()
    return { connected: row?.ok === 1, mode: 'WAL' }
  } catch (error) {
    return { connected: false, error: error.message }
  }
}

export function closeDb() {
  if (closed) return
  closed = true
  try {
    db.exec('PRAGMA wal_checkpoint(TRUNCATE)')
  } catch {
    // ignore checkpoint error during shutdown
  }
  try {
    db.close()
  } catch {
    // already closed
  }
}
