import http from 'node:http'
import { createApp } from './app.js'
import { CLIENT_PORT, DB_PATH, HOST, PORT, SERVE_CLIENT } from './config/env.js'
import { closeDb } from './database/connection.js'
import { initSchema } from './database/schema.js'
import { seedDatabaseIfEmpty } from './database/seed.js'
import { logActivity } from './services/activityService.js'
import { initSocketServer } from './sockets/socketServer.js'
import { getLanInterfaces } from './utils/network.js'

initSchema()
const seeded = seedDatabaseIfEmpty()
if (seeded) {
  console.log('[DB] Initialized SQLite database with Ganesh (demo) seed data.')
}

const startedAt = Date.now()
const app = createApp({ startedAt })
const httpServer = http.createServer(app)
const realtime = initSocketServer(httpServer)
app.locals.realtime = realtime

const displayPort = SERVE_CLIENT ? PORT : CLIENT_PORT

httpServer.listen(PORT, HOST, () => {
  const interfaces = getLanInterfaces()
  console.log('')
  console.log('============================================================')
  console.log('  Student Skill Exchange - Local Network Client-Server Host')
  console.log('============================================================')
  console.log('  Listening on : ' + HOST + ':' + PORT)
  console.log('  Database     : ' + DB_PATH)
  console.log('  This laptop  : http://127.0.0.1:' + displayPort)
  if (interfaces.length) {
    interfaces.forEach((iface) => {
      console.log('  Wi-Fi / LAN  : http://' + iface.address + ':' + displayPort + ' (' + iface.name + ')')
    })
  } else {
    console.log('  Wi-Fi / LAN  : No external IPv4 interface detected right now.')
  }
  if (!SERVE_CLIENT) {
    console.log('  Dev API Port : ' + PORT + ' (proxied by Vite on port ' + CLIENT_PORT + ')')
  }
  console.log('============================================================')
  console.log('')
  logActivity('SYSTEM', 'Server started on ' + HOST + ':' + PORT, 'Server')
})

httpServer.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error('Port ' + PORT + ' is already in use. Stop the other process or change PORT in .env.')
  } else {
    console.error('[Server Startup Error]', error)
  }
  closeDb()
  process.exit(1)
})

let shuttingDown = false
function shutdown(signal) {
  if (shuttingDown) return
  shuttingDown = true
  console.log('\nReceived ' + signal + '. Shutting down Student Skill Exchange server cleanly...')
  logActivity('SYSTEM', 'Server shutting down (' + signal + ')', 'Server')

  realtime.io.close(() => {
    httpServer.close(() => {
      closeDb()
      console.log('HTTP server, Socket.IO, and SQLite database closed cleanly.')
      process.exit(0)
    })
  })

  setTimeout(() => {
    closeDb()
    process.exit(0)
  }, 5000).unref()
}

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))
