const USER_STORAGE_KEY = 'user'

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function setStoredUser(user) {
  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user))
}

export function clearStoredUser() {
  localStorage.removeItem(USER_STORAGE_KEY)
}

export function getRoleHome(role) {
  return role === 'employer' ? '/employer' : '/hr'
}

export function formatDateTime(isoString) {
  if (!isoString) return '—'
  // SQLite drops timezone offsets on naive UTC timestamps; append Z when none is present.
  const hasOffset = /([zZ]|[+-]\d{2}:\d{2})$/.test(isoString)
  const normalized = hasOffset ? isoString : `${isoString}Z`
  const date = new Date(normalized)
  return Number.isNaN(date.getTime()) ? isoString : date.toLocaleString()
}
