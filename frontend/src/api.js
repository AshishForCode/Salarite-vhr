const API_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:8000'
).replace(/\/+$/, '')

// Convert http(s):// API base URL into ws(s):// so local and Render WebSockets both work.
export const WS_URL = `${API_URL.replace(/^http/, 'ws')}/ws`
export const JITSI_BASE_URL = (
  import.meta.env.VITE_JITSI_URL || 'https://meet.jit.si'
).replace(/\/+$/, '')

async function request(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  })

  if (!response.ok) {
    // Surface backend error details (e.g. 401/422 messages) cleanly in the UI.
    const errorData = await response.json().catch(() => ({}))
    throw new Error(errorData.detail || `Request failed (${response.status})`)
  }

  return response.json()
}

export function login(email, password) {
  return request('/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
}

export function pingHealth() {
  return request('/health')
}

export function getUsers(role) {
  const qs = role ? `?role=${encodeURIComponent(role)}` : ''
  return request(`/users${qs}`)
}

export function getTasks(params = {}) {
  const query = new URLSearchParams()
  if (params.status) query.set('status', params.status)
  if (params.priority) query.set('priority', params.priority)
  const qs = query.toString()
  return request(`/tasks${qs ? `?${qs}` : ''}`)
}

export function createTask(data) {
  return request('/tasks', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export function updateTask(taskId, data) {
  return request(`/tasks/${taskId}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  })
}

export function getInterviews(status) {
  const qs = status ? `?status=${encodeURIComponent(status)}` : ''
  return request(`/interviews${qs}`)
}

export function getInterview(interviewId) {
  return request(`/interviews/${interviewId}`)
}

export function createInterview(data) {
  return request('/interviews', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export function updateInterviewStatus(interviewId, status) {
  return request(`/interviews/${interviewId}`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  })
}

export function getActivities() {
  return request('/activities')
}
