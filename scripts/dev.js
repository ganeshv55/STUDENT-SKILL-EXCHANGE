import { spawn } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { CLIENT_PORT } from '../server/config/env.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '..')
const isWin = process.platform === 'win32'

const backend = spawn(process.execPath, [path.join(rootDir, 'server', 'server.js')], {
  cwd: rootDir,
  stdio: 'inherit',
  env: { ...process.env, SERVE_CLIENT: '0' },
})

const viteCmd = isWin ? 'npx.cmd' : 'npx'
const frontend = spawn(
  viteCmd,
  ['vite', '--host', '0.0.0.0', '--port', String(CLIENT_PORT), '--strictPort'],
  {
    cwd: rootDir,
    stdio: 'inherit',
    shell: isWin,
    env: process.env,
  },
)

let exiting = false
function shutdown(code = 0) {
  if (exiting) return
  exiting = true
  backend.kill('SIGINT')
  frontend.kill('SIGINT')
  setTimeout(() => process.exit(code), 300).unref()
}

backend.on('exit', (code) => {
  if (!exiting && code !== 0) shutdown(code ?? 1)
})
frontend.on('exit', (code) => {
  if (!exiting && code !== 0) shutdown(code ?? 1)
})

process.on('SIGINT', () => shutdown(0))
process.on('SIGTERM', () => shutdown(0))
