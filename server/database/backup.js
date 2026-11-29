import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { BACKUP_DIR, DB_PATH } from '../config/env.js'
import { closeDb, db } from './connection.js'

export function createDatabaseBackup() {
  fs.mkdirSync(BACKUP_DIR, { recursive: true })
  const stamp = new Date().toISOString().replace(/[:.]/g, '-')
  const backupPath = path.join(BACKUP_DIR, `skill-exchange-${stamp}.db`)
  const escaped = backupPath.replace(/'/g, "''")
  db.exec(`VACUUM INTO '${escaped}'`)
  return backupPath
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)

if (isDirectRun) {
  try {
    if (!fs.existsSync(DB_PATH)) {
      console.error(`No database file found at ${DB_PATH}. Start the server first to initialize it.`)
      process.exit(1)
    }
    const target = createDatabaseBackup()
    console.log(`Database backup created successfully:\n  Source: ${DB_PATH}\n  Backup: ${target}`)
  } finally {
    closeDb()
  }
}
