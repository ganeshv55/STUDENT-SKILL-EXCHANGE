// Clear legacy localStorage demo keys so all devices rely on the central laptop server
localStorage.removeItem('sse_app_v1')
localStorage.removeItem('sse_session')
localStorage.removeItem('sse_token')

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.status = status
  }
}

export async function api(path, { method = 'GET', body } = {}) {
  let response
  try {
    response = await fetch(path, {
      method,
      credentials: 'include',
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError(
      'Cannot reach the laptop server. Ensure the server is running and this device is on the same Wi-Fi.',
      0,
    )
  }

  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new ApiError(data.error || 'Request failed.', response.status)
  }
  return data
}
