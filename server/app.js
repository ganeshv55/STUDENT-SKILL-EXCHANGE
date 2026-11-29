import fs from 'node:fs'
import path from 'node:path'
import express from 'express'
import helmet from 'helmet'
import { ROOT_DIR, SERVE_CLIENT } from './config/env.js'
import { attachAuth } from './middleware/auth.js'
import { apiNotFound, errorHandler } from './middleware/errorHandler.js'
import apiRoutes from './routes/index.js'

export function createApp({ startedAt = Date.now() } = {}) {
  const app = express()
  app.disable('x-powered-by')
  app.locals.startedAt = startedAt

  // Configure Helmet for local LAN HTTP deployment without breaking plain HTTP asset loading
  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginOpenerPolicy: false,
      originAgentCluster: false,
      hsts: false,
    }),
  )

  app.use(express.json({ limit: '1mb' }))
  app.use(attachAuth)

  app.use('/api', apiRoutes)
  app.use('/api', apiNotFound)

  if (SERVE_CLIENT) {
    const distDir = path.join(ROOT_DIR, 'dist')
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir))
      app.use((req, res, next) => {
        if (req.method !== 'GET' || req.path.startsWith('/api') || req.path.startsWith('/socket.io')) {
          return next()
        }
        res.sendFile(path.join(distDir, 'index.html'), (error) => {
          if (error) next(error)
        })
      })
    }
  }

  app.use(errorHandler)
  return app
}
