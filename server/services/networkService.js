import { CLIENT_PORT, HOST, PORT, SERVE_CLIENT } from '../config/env.js'
import { checkDatabaseHealth, db } from '../database/connection.js'
import { getLanInterfaces } from '../utils/network.js'
import { getRecentActivity } from './activityService.js'

export function getNetworkStatus({ startedAt, connectedClients = 0, onlineUsers = [] } = {}) {
  const interfaces = getLanInterfaces()
  const addresses = interfaces.map((item) => item.address)
  const activePort = SERVE_CLIENT ? PORT : CLIENT_PORT
  const dbHealth = checkDatabaseHealth()

  const counts = dbHealth.connected
    ? {
        users: db.prepare('SELECT COUNT(*) AS n FROM users').get().n,
        requests: db.prepare('SELECT COUNT(*) AS n FROM exchange_requests').get().n,
        messages: db.prepare('SELECT COUNT(*) AS n FROM messages').get().n,
        sessions: db.prepare('SELECT COUNT(*) AS n FROM learning_sessions').get().n,
        ratings: db.prepare('SELECT COUNT(*) AS n FROM ratings').get().n,
      }
    : null

  return {
    status: dbHealth.connected ? 'online' : 'degraded',
    apiHealth: 'healthy',
    host: HOST,
    port: activePort,
    apiPort: PORT,
    mode: SERVE_CLIENT ? 'production-unified' : 'development-proxied',
    uptimeSeconds: Math.floor((Date.now() - startedAt) / 1000),
    startedAt,
    addresses,
    interfaces: interfaces.map(({ name, address, isPrivateLan }) => ({
      name,
      address,
      isPrivateLan,
      url: `http://${address}:${activePort}`,
    })),
    localUrl: `http://127.0.0.1:${activePort}`,
    database: {
      connected: dbHealth.connected,
      mode: dbHealth.mode || 'unknown',
      counts,
    },
    clients: {
      connectedSockets: connectedClients,
      onlineUserCount: onlineUsers.length,
    },
    recentActivity: getRecentActivity(15),
  }
}
