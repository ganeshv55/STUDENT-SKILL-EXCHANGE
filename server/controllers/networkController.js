import { checkDatabaseHealth } from '../database/connection.js'
import { asyncHandler } from '../middleware/errorHandler.js'
import { getNetworkStatus } from '../services/networkService.js'

export const getHealth = asyncHandler(async (req, res) => {
  const dbHealth = checkDatabaseHealth()
  res.status(dbHealth.connected ? 200 : 503).json({
    ok: dbHealth.connected,
    database: dbHealth.connected ? 'connected' : 'error',
    uptimeSeconds: Math.floor((Date.now() - req.app.locals.startedAt) / 1000),
  })
})

export const getNetwork = asyncHandler(async (req, res) => {
  const metrics = req.app.locals.realtime?.getMetrics?.() || {
    connectedSockets: 0,
    onlineUsers: [],
  }
  res.json(
    getNetworkStatus({
      startedAt: req.app.locals.startedAt,
      connectedClients: metrics.connectedSockets,
      onlineUsers: metrics.onlineUsers,
    }),
  )
})
