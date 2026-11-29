import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'
import cors from 'cors'
import { HttpError } from './validate.js'
import {
  addRating,
  addSession,
  addSkill,
  getState,
  login,
  loginDemo,
  logout,
  register,
  removeSkill,
  sendMessage,
  sendRequest,
  startConversation,
  updateProfile,
  updateRequestStatus,
  updateSkill,
  userIdForToken,
} from './store.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const HOST = process.env.HOST || '0.0.0.0'
const PORT = Number(process.env.PORT || 4000)
const serveClient = process.env.npm_lifecycle_event === 'start' || process.env.SERVE_CLIENT === '1'
const clientPort = serveClient ? PORT : Number(process.env.CLIENT_PORT || 5173)

const app = express()
app.disable('x-powered-by')
app.use(cors({ origin: true }))
app.use(express.json({ limit: '1mb' }))

function lanAddresses() {
  const addresses = []
  for (const entries of Object.values(os.networkInterfaces())) {
    for (const entry of entries || []) {
      const family = entry.family
      const isIpv4 = family === 'IPv4' || family === 4
      if (isIpv4 && !entry.internal) addresses.push(entry.address)
    }
  }
  return addresses
}

function tokenFrom(req) {
  const header = req.headers.authorization || ''
  return header.startsWith('Bearer ') ? header.slice(7) : ''
}

function requireUser(req, res, next) {
  const userId = userIdForToken(tokenFrom(req))
  if (!userId) return res.status(401).json({ error: 'Sign in required.' })
  req.userId = userId
  next()
}

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next)

app.get('/api/health', (req, res) => {
  res.json({ ok: true })
})

app.get('/api/network', (req, res) => {
  res.json({
    host: HOST,
    port: clientPort,
    apiPort: PORT,
    addresses: lanAddresses(),
  })
})

app.post('/api/auth/login', wrap(async (req, res) => {
  res.json(login(req.body?.email, req.body?.password))
}))

app.post('/api/auth/demo', wrap(async (req, res) => {
  res.json(loginDemo())
}))

app.post('/api/auth/register', wrap(async (req, res) => {
  res.status(201).json(register(req.body || {}))
}))

app.post('/api/auth/logout', (req, res) => {
  logout(tokenFrom(req))
  res.json({ ok: true })
})

app.get('/api/state', requireUser, wrap(async (req, res) => {
  res.json(getState(req.userId))
}))

app.post('/api/profile', requireUser, wrap(async (req, res) => {
  res.json(updateProfile(req.userId, req.body || {}))
}))

app.post('/api/skills', requireUser, wrap(async (req, res) => {
  const { kind, index, skill } = req.body || {}
  if (req.body?.action === 'remove') return res.json(removeSkill(req.userId, kind, index))
  if (req.body?.action === 'update') return res.json(updateSkill(req.userId, kind, index, skill))
  res.status(201).json(addSkill(req.userId, kind, skill))
}))

app.post('/api/requests', requireUser, wrap(async (req, res) => {
  res.status(201).json(sendRequest(req.userId, req.body || {}))
}))

app.post('/api/requests/:id/status', requireUser, wrap(async (req, res) => {
  res.json(updateRequestStatus(req.userId, req.params.id, req.body?.status))
}))

app.post('/api/conversations', requireUser, wrap(async (req, res) => {
  res.status(201).json(startConversation(req.userId, req.body?.studentId))
}))

app.post('/api/conversations/:id/messages', requireUser, wrap(async (req, res) => {
  res.status(201).json(sendMessage(req.userId, req.params.id, req.body?.text))
}))

app.post('/api/sessions', requireUser, wrap(async (req, res) => {
  res.status(201).json(addSession(req.userId, req.body || {}))
}))

app.post('/api/ratings', requireUser, wrap(async (req, res) => {
  res.status(201).json(addRating(req.userId, req.body || {}))
}))

if (serveClient) {
  const dist = path.join(__dirname, '..', 'dist')
  app.use(express.static(dist))
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api')) return next()
    res.sendFile(path.join(dist, 'index.html'), (error) => {
      if (error) next(error)
    })
  })
}

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error)
  const status = error instanceof HttpError ? error.status : 500
  if (status === 500) console.error(error)
  res.status(status).json({ error: status === 500 ? 'Something went wrong on the server.' : error.message })
})

const server = app.listen(PORT, HOST, () => {
  const addresses = lanAddresses()
  console.log(`Student Skill Exchange is listening on ${HOST}:${PORT}`)
  console.log(`This laptop: http://127.0.0.1:${clientPort}`)
  addresses.forEach((ip) => {
    console.log(`Other devices on this Wi-Fi: http://${ip}:${clientPort}`)
  })
  if (!serveClient) {
    console.log(`API only on port ${PORT}. The website is served by Vite on port ${clientPort}.`)
  }
})

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`Port ${PORT} is already in use. Stop the other server or set PORT to a free port.`)
  } else {
    console.error(error)
  }
  process.exit(1)
})
