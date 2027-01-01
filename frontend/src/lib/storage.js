const THREADS_KEY = 'researchx.threads.v1'
const THEME_KEY = 'researchx.theme.v1'
const MODE_KEY = 'researchx.mode.v1'

export function loadThreads() {
  try {
    const raw = localStorage.getItem(THREADS_KEY)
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

export function saveThreads(threads) {
  try {
    localStorage.setItem(THREADS_KEY, JSON.stringify(threads.slice(0, 40)))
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
