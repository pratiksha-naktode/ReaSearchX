import { loadToken } from './storage'

const API_BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '')

function createApiError(message, status) {
  const err = new Error(message)
  err.status = status
  return err
}

function getAuthHeaders(tokenOverride = null) {
  const token = tokenOverride || loadToken()
  return token ? { Authorization: `Bearer ${token}` } : {}
}

export async function checkHealth() {
  const start = performance.now()
  try {
    const res = await fetch(`${API_BASE}/health`, {
      method: 'GET',
      cache: 'no-store',
    })
    if (!res.ok) {
      return { online: false, error: `HTTP ${res.status}`, latencyMs: Math.round(performance.now() - start) }
    }
    const data = await res.json()
    return {
      online: true,
      latencyMs: Math.round(performance.now() - start),
      message: data.message || 'healthy',
      model: data.model || 'gemini-3.5-flash-lite',
      tools: Array.isArray(data.tools) ? data.tools : ['webSearch', 'fetch_url'],
      authEnabled: Boolean(data.authEnabled),
      hasGoogleKey: data.hasGoogleKey ?? true,
      hasAteveKey: data.hasAteveKey ?? true,
    }
  } catch (err) {
    return {
      online: false,
      error: err?.message || 'Backend unreachable',
      latencyMs: null,
    }
  }
}

export async function registerUser({ name, email, password }) {
  const res = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, password }),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw createApiError(data?.error || `Registration failed (${res.status})`, res.status)
  }
  return data
}

export async function loginUser({ email, password }) {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw createApiError(data?.error || `Sign in failed (${res.status})`, res.status)
  }
  return data
}

export async function fetchCurrentUser(token) {
  const res = await fetch(`${API_BASE}/auth/me`, {
    method: 'GET',
    headers: { ...getAuthHeaders(token) },
    cache: 'no-store',
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw createApiError(data?.error || `Session invalid (${res.status})`, res.status)
  }
  return data.user
}

export async function sendResearch({ query, history = [], mode = 'balanced', signal, token }) {
  const res = await fetch(`${API_BASE}/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(token),
    },
    body: JSON.stringify({ query, history, mode }),
    signal,
  })

  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw createApiError(data?.error || `Request failed with status ${res.status}`, res.status)
  }

  return {
    response: data?.response || '',
    sources: Array.isArray(data?.sources) ? data.sources : [],
    trace: Array.isArray(data?.trace) ? data.trace : [],
    meta: data?.meta || null,
  }
}

/**
 * Streams real-time LangGraph execution steps via SSE (/chat/stream)
 * and transparently falls back to /chat if streaming is unavailable.
 */
export async function streamResearch({ query, history = [], mode = 'balanced', signal, token, onEvent }) {
  const res = await fetch(`${API_BASE}/chat/stream`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
      ...getAuthHeaders(token),
    },
    body: JSON.stringify({ query, history, mode }),
    signal,
  })

  if (res.status === 404 || res.status === 405) {
    onEvent?.('status', { node: 'llm', label: 'Running ResearchX agent' })
    const result = await sendResearch({ query, history, mode, signal, token })
    onEvent?.('final', result)
    return result
  }

  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    throw createApiError(data?.error || `Request failed with status ${res.status}`, res.status)
  }

  if (!res.body) {
    const result = await sendResearch({ query, history, mode, signal, token })
    onEvent?.('final', result)
    return result
  }

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let finalResult = null

  const processBlock = (block) => {
    const lines = block.split(/\r?\n/)
    let eventName = 'message'
    const dataLines = []

    for (const line of lines) {
      if (line.startsWith('event:')) {
        eventName = line.slice(6).trim()
      } else if (line.startsWith('data:')) {
        dataLines.push(line.slice(5).trim())
      }
    }

    if (!dataLines.length) return
    const rawData = dataLines.join('\n')
    let payload
    try {
      payload = JSON.parse(rawData)
    } catch {
      payload = { raw: rawData }
    }

    if (eventName === 'error') {
      throw new Error(payload?.error || 'Streaming error')
    }
    if (eventName === 'final') {
      finalResult = payload
    }
    onEvent?.(eventName, payload)
  }

  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })

    let boundaryIdx
    while ((boundaryIdx = buffer.search(/\r?\n\r?\n/)) !== -1) {
      const block = buffer.slice(0, boundaryIdx)
      const sepMatch = buffer.slice(boundaryIdx).match(/^\r?\n\r?\n/)
      buffer = buffer.slice(boundaryIdx + (sepMatch ? sepMatch[0].length : 2))
      if (block.trim()) {
        processBlock(block)
      }
    }
  }

  if (buffer.trim()) {
    processBlock(buffer)
  }

  return finalResult
}
