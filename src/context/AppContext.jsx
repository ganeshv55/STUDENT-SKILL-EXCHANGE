import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { io } from 'socket.io-client'
import { api } from '../api'

const AppContext = createContext(null)

const emptyState = {
  user: null,
  students: [],
  requests: [],
  conversations: [],
  sessions: [],
  ratings: [],
  receivedRatings: [],
  skillCatalog: [],
}

export function AppProvider({ children }) {
  const [data, setData] = useState(emptyState)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [socketConnected, setSocketConnected] = useState(false)
  const socketRef = useRef(null)

  const applyState = useCallback((payload) => {
    if (!payload || !payload.user) return
    setData({
      user: payload.user,
      students: payload.students || [],
      requests: payload.requests || [],
      conversations: payload.conversations || [],
      sessions: payload.sessions || [],
      ratings: payload.ratings || [],
      receivedRatings: payload.receivedRatings || [],
      skillCatalog: payload.skillCatalog || [],
    })
  }, [])

  const refreshState = useCallback(async () => {
    try {
      const payload = await api('/api/state')
      applyState(payload)
      setError('')
      return payload
    } catch (err) {
      if (err.status === 401) {
        setData(emptyState)
      } else {
        setError(err.message)
      }
      return null
    }
  }, [applyState])

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const payload = await api('/api/auth/me')
        if (active) applyState(payload)
      } catch {
        if (active) setData(emptyState)
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => {
      active = false
    }
  }, [applyState])

  const currentUserId = data.user?.id || null

  useEffect(() => {
    if (!currentUserId) {
      if (socketRef.current) {
        socketRef.current.disconnect()
        socketRef.current = null
      }
      setSocketConnected(false)
      return undefined
    }

    const socket = io({
      withCredentials: true,
      transports: ['websocket', 'polling'],
      reconnection: true,
    })
    socketRef.current = socket

    socket.on('connect', () => {
      setSocketConnected(true)
      refreshState()
    })

    socket.on('disconnect', () => {
      setSocketConnected(false)
    })

    socket.on('state:refresh', () => {
      refreshState()
    })

    socket.on('presence:update', ({ userId, online }) => {
      setData((prev) => ({
        ...prev,
        students: prev.students.map((s) => (s.id === userId ? { ...s, online } : s)),
      }))
    })

    socket.on('message:new', ({ conversationId, message }) => {
      if (!conversationId || !message) return
      setData((prev) => {
        const exists = prev.conversations.some((c) => c.id === conversationId)
        if (!exists) return prev
        return {
          ...prev,
          conversations: prev.conversations.map((conv) => {
            if (conv.id !== conversationId) return conv
            if (conv.messages.some((m) => m.id === message.id)) return conv
            return {
              ...conv,
              messages: [
                ...conv.messages,
                {
                  id: message.id,
                  from: message.senderId === prev.user?.id ? 'me' : 'them',
                  senderId: message.senderId,
                  text: message.text,
                  time: message.time,
                  createdAt: message.createdAt,
                },
              ],
            }
          }),
        }
      })
    })

    return () => {
      socket.disconnect()
      socketRef.current = null
      setSocketConnected(false)
    }
  }, [currentUserId, refreshState])

  const runMutation = useCallback(
    async (path, options) => {
      setError('')
      const payload = await api(path, options)
      if (payload?.user) applyState(payload)
      return payload
    },
    [applyState],
  )

  const login = async ({ email, password }) => {
    await runMutation('/api/auth/login', { method: 'POST', body: { email, password } })
    return { ok: true }
  }

  const loginDemo = async () => {
    await runMutation('/api/auth/demo', { method: 'POST' })
    return { ok: true }
  }

  const register = async (form) => {
    await runMutation('/api/auth/register', { method: 'POST', body: form })
    return { ok: true }
  }

  const logout = async () => {
    try {
      await api('/api/auth/logout', { method: 'POST' })
    } catch {
      // clear client state even if server is unreachable
    }
    setData(emptyState)
    setError('')
  }

  const updateProfile = (patch) =>
    runMutation('/api/profile', { method: 'POST', body: patch })

  const addSkill = (kind, skill) =>
    runMutation('/api/skills', { method: 'POST', body: { kind, skill } })

  const updateSkill = (kind, index, skill) =>
    runMutation('/api/skills', { method: 'POST', body: { action: 'update', kind, index, skill } })

  const removeSkill = (kind, index) =>
    runMutation('/api/skills', { method: 'POST', body: { action: 'remove', kind, index } })

  const sendRequest = (payload) =>
    runMutation('/api/requests', { method: 'POST', body: payload })

  const updateRequestStatus = (id, status) =>
    runMutation(`/api/requests/${encodeURIComponent(id)}/status`, {
      method: 'POST',
      body: { status },
    })

  const startConversation = async (studentId) => {
    const payload = await runMutation('/api/conversations', {
      method: 'POST',
      body: { studentId },
    })
    return payload.conversationId
  }

  const sendMessage = async (conversationId, text) => {
    const payload = await runMutation(
      `/api/conversations/${encodeURIComponent(conversationId)}/messages`,
      { method: 'POST', body: { text } },
    )
    return payload
  }

  const markConversationRead = async (conversationId) => {
    if (!conversationId) return
    await runMutation(`/api/conversations/${encodeURIComponent(conversationId)}/read`, {
      method: 'POST',
    })
  }

  const addSession = (session) =>
    runMutation('/api/sessions', { method: 'POST', body: session })

  const updateSession = (id, patch) =>
    runMutation(`/api/sessions/${encodeURIComponent(id)}`, { method: 'PATCH', body: patch })

  const addRating = (entry) =>
    runMutation('/api/ratings', { method: 'POST', body: entry })

  const discoverStudents = useCallback(async (params = {}) => {
    const search = new URLSearchParams()
    if (params.q) search.set('q', params.q)
    if (params.category && params.category !== 'All') search.set('category', params.category)
    if (params.availability && params.availability !== 'All') {
      search.set('availability', params.availability)
    }
    if (params.level && params.level !== 'All') search.set('level', params.level)
    const query = search.toString()
    return api(`/api/students${query ? `?${query}` : ''}`)
  }, [])

  const currentUser = data.user
  const peers = data.students
  const getStudent = useCallback((id) => peers.find((s) => s.id === id), [peers])

  const value = useMemo(
    () => ({
      data,
      currentUser,
      peers,
      loading,
      error,
      socketConnected,
      clearError: () => setError(''),
      refreshState,
      login,
      loginDemo,
      register,
      logout,
      updateProfile,
      addSkill,
      updateSkill,
      removeSkill,
      sendRequest,
      updateRequestStatus,
      sendMessage,
      startConversation,
      markConversationRead,
      addSession,
      updateSession,
      addRating,
      discoverStudents,
      getStudent,
    }),
    [data, currentUser, peers, loading, error, socketConnected, refreshState, discoverStudents, getStudent],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used within AppProvider')
  return ctx
}
