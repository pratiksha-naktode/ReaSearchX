const THREADS_KEY_PREFIX = 'researchx.threads.v1'
const THEME_KEY = 'researchx.theme.v1'
const MODE_KEY = 'researchx.mode.v1'
const TOKEN_KEY = 'researchx.auth.token.v1'
const USER_KEY = 'researchx.auth.user.v1'

function getThreadsKey(userId) {
  return userId ? `${THREADS_KEY_PREFIX}.${userId}` : THREADS_KEY_PREFIX
}

export function loadThreads(userId) {
  try {
    const raw = localStorage.getItem(getThreadsKey(userId))
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.map((t) => ({
      ...t,
      messages: Array.isArray(t.messages)
        ? t.messages.map((m) => (m.status === 'streaming' ? { ...m, status: 'done' } : m))
        : [],
    }))
  } catch {
    return []
  }
}

export function saveThreads(threads, userId) {
  try {
    localStorage.setItem(getThreadsKey(userId), JSON.stringify(threads.slice(0, 40)))
  } catch {
    // Ignore storage quota errors
  }
}

export function loadTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY)
    return saved === 'light' || saved === 'dark' ? saved : 'dark'
  } catch {
    return 'dark'
  }
}

export function saveTheme(theme) {
  try {
    localStorage.setItem(THEME_KEY, theme)
  } catch {
    // Ignore
  }
}

export function loadMode() {
  try {
    const saved = localStorage.getItem(MODE_KEY)
    return saved === 'quick' || saved === 'balanced' || saved === 'deep' ? saved : 'balanced'
  } catch {
    return 'balanced'
  }
}

export function saveMode(mode) {
  try {
    localStorage.setItem(MODE_KEY, mode)
  } catch {
    // Ignore
  }
}

export function loadToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || null
  } catch {
    return null
  }
}

export function saveToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token)
    }
  } catch {
    // Ignore
  }
}

export function loadUser() {
  try {
    const raw = localStorage.getItem(USER_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function saveUser(user) {
  try {
    if (user) {
      localStorage.setItem(USER_KEY, JSON.stringify(user))
    }
  } catch {
    // Ignore
  }
}

export function clearAuth() {
  try {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
  } catch {
    // Ignore
  }
}
