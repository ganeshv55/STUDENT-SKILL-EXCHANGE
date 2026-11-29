import { Server } from 'socket.io'
import { extractTokenFromHeaders } from '../middleware/auth.js'
import { userIdForToken } from '../services/authService.js'
import { markConversationRead, sendMessage } from '../services/chatService.js'
import { setOnlineStatus } from '../services/studentService.js'

export function initSocketServer(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: true,
      credentials: true,
    },
  })

  // userId -> Set<socketId>
  const userSockets = new Map()

  function getOnlineUserIds() {
    return new Set(userSockets.keys())
  }

  function getMetrics() {
    let connectedSockets = 0
    for (const set of userSockets.values()) connectedSockets += set.size
    return {
      connectedSockets,
      onlineUsers: Array.from(userSockets.keys()),
    }
  }

  function emitToUsers(userIds, event, payload) {
    const unique = [...new Set(userIds.filter(Boolean))]
    unique.forEach((uid) => {
      io.to(`user:${uid}`).emit(event, payload)
    })
  }

  function broadcastNetworkPulse() {
    io.emit('network:clients', getMetrics())
  }

  io.use((socket, next) => {
    const token =
      socket.handshake.auth?.token || extractTokenFromHeaders(socket.handshake.headers || {})
    const userId = userIdForToken(token)
    if (!userId) {
      return next(new Error('Authentication required for real-time connection.'))
    }
    socket.userId = userId
    next()
  })

  io.on('connection', (socket) => {
    const { userId } = socket
    socket.join(`user:${userId}`)

    if (!userSockets.has(userId)) {
      userSockets.set(userId, new Set())
    }
    const socketsForUser = userSockets.get(userId)
    const becameOnline = socketsForUser.size === 0
    socketsForUser.add(socket.id)

    if (becameOnline) {
      setOnlineStatus(userId, true)
      io.emit('presence:update', { userId, online: true })
    }
    broadcastNetworkPulse()

    socket.on('chat:send', (payload, ack) => {
      try {
        const result = sendMessage(userId, payload?.conversationId, payload?.text)
        emitToUsers(result.members, 'message:new', {
          conversationId: result.conversationId,
          message: result.message,
        })
        emitToUsers(result.members, 'state:refresh', { reason: 'message' })
        if (typeof ack === 'function') ack({ ok: true, message: result.message })
      } catch (error) {
        if (typeof ack === 'function') ack({ ok: false, error: error.message })
      }
    })

    socket.on('chat:read', (payload, ack) => {
      try {
        if (payload?.conversationId) {
          markConversationRead(userId, payload.conversationId)
          emitToUsers([userId], 'state:refresh', { reason: 'read' })
        }
        if (typeof ack === 'function') ack({ ok: true })
      } catch (error) {
        if (typeof ack === 'function') ack({ ok: false, error: error.message })
      }
    })

    socket.on('disconnect', () => {
      const set = userSockets.get(userId)
      if (set) {
        set.delete(socket.id)
        if (set.size === 0) {
          userSockets.delete(userId)
          setOnlineStatus(userId, false)
          io.emit('presence:update', { userId, online: false })
        }
      }
      broadcastNetworkPulse()
    })
  })

  return {
    io,
    getOnlineUserIds,
    getMetrics,
    emitToUsers,
  }
}
