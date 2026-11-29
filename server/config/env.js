import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
export const ROOT_DIR = path.resolve(__dirname, '..', '..')

dotenv.config({ path: path.join(ROOT_DIR, '.env') })

export const HOST = process.env.HOST || '0.0.0.0'
export const PORT = Number(process.env.PORT || 3000)
export const CLIENT_PORT = Number(process.env.CLIENT_PORT || 5173)
export const NODE_ENV = process.env.NODE_ENV || 'development'

export const DATA_DIR = path.join(ROOT_DIR, 'server', 'data')
export const DB_PATH = process.env.DB_PATH
  ? path.resolve(ROOT_DIR, process.env.DB_PATH)
  : path.join(DATA_DIR, 'skill-exchange.db')
export const BACKUP_DIR = process.env.BACKUP_DIR
  ? path.resolve(ROOT_DIR, process.env.BACKUP_DIR)
  : path.join(DATA_DIR, 'backups')

export const COOKIE_NAME = process.env.COOKIE_NAME || 'sse_session'
export const SESSION_TTL_MS = Number(process.env.SESSION_TTL_MS || 7 * 24 * 60 * 60 * 1000)
export const SERVE_CLIENT =
  process.env.SERVE_CLIENT === '1' ||
  process.env.npm_lifecycle_event === 'start' ||
  NODE_ENV === 'production'
