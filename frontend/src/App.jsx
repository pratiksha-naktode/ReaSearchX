import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { MotionConfig } from 'framer-motion'
import {
  Download,
  GitBranch,
  Library,
  Menu,
  PanelRightClose,
  Plus,
} from 'lucide-react'
import Sidebar from './components/Sidebar'
import WelcomeScreen from './components/WelcomeScreen'
import MessageBubble from './components/MessageBubble'
import Composer from './components/Composer'
import InspectorDrawer from './components/InspectorDrawer'
import CommandPalette from './components/CommandPalette'
import AuthScreen from './components/AuthScreen'
import ResearchOrb from './components/ResearchOrb'
import { checkHealth, fetchCurrentUser, streamResearch } from './lib/api'
import { createThread, deriveTitle } from './lib/constants'
import {
  clearAuth,
  loadMode,
  loadTheme,
  loadThreads,
  loadToken,
  loadUser,
  saveMode,
  saveTheme,
  saveThreads,
  saveToken,
  saveUser,
} from './lib/storage'

export default function App() {
  const [token, setToken] = useState(() => loadToken())
  const [user, setUser] = useState(() => loadUser())
  const [authChecking, setAuthChecking] = useState(() => Boolean(loadToken()))
  const [authMessage, setAuthMessage] = useState('')

  const [threads, setThreads] = useState(() => {
    const initialUser = loadUser()
    const saved = loadThreads(initialUser?.id)
    return saved.length > 0 ? saved : [createThread()]
  })
  const [activeThreadId, setActiveThreadId] = useState(() => {
    const initialUser = loadUser()
    const saved = loadThreads(initialUser?.id)
    return saved[0]?.id || null
  })
  const [theme, setTheme] = useState(() => loadTheme())
  const [mode, setMode] = useState(() => loadMode())
  const [input, setInput] = useState('')
  const [health, setHealth] = useState({ online: false, checking: true, latencyMs: null })
  const [isGenerating, setIsGenerating] = useState(false)
  const [activeNode, setActiveNode] = useState(null)
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)
  const [inspectorOpen, setInspectorOpen] = useState(false)
  const [inspectorTab, setInspectorTab] = useState('sources')
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [focusedSources, setFocusedSources] = useState(null)

  const abortRef = useRef(null)
  const messagesEndRef = useRef(null)

  const handleLogout = useCallback((message = '') => {
    abortRef.current?.abort()
    abortRef.current = null
    setIsGenerating(false)
    setActiveNode(null)
    setInspectorOpen(false)
    setPaletteOpen(false)
    setFocusedSources(null)
    clearAuth()
    setToken(null)
    setUser(null)
    setAuthMessage(message)
  }, [])

  const handleAuthenticated = useCallback((nextToken, nextUser) => {
    saveToken(nextToken)
    saveUser(nextUser)
    setToken(nextToken)
    setUser(nextUser)
    setAuthMessage('')
    const userThreads = loadThreads(nextUser?.id)
    const hydrated = userThreads.length > 0 ? userThreads : [createThread()]
    setThreads(hydrated)
    setActiveThreadId(hydrated[0].id)
  }, [])

  // Validate stored JWT on initial mount
  useEffect(() => {
    const storedToken = loadToken()
    if (!storedToken) {
      setAuthChecking(false)
      return
    }

    let cancelled = false
    fetchCurrentUser(storedToken)
      .then((verifiedUser) => {
        if (cancelled) return
        saveUser(verifiedUser)
        setUser(verifiedUser)
        setToken(storedToken)
      })
      .catch((err) => {
        if (cancelled) return
        if (err?.status === 401) {
          handleLogout(err.message || 'Your session expired. Please sign in again.')
        }
      })
      .finally(() => {
        if (!cancelled) setAuthChecking(false)
      })

    return () => {
      cancelled = true
    }
  }, [handleLogout])

  // Ensure activeThreadId always points to an existing thread
  useEffect(() => {
    if (!activeThreadId || !threads.some((t) => t.id === activeThreadId)) {
      setActiveThreadId(threads[0]?.id || null)
    }
  }, [threads, activeThreadId])

  // Apply theme to root HTML element
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    saveTheme(theme)
  }, [theme])

  useEffect(() => {
    saveMode(mode)
  }, [mode])

  useEffect(() => {
    if (user?.id) {
      saveThreads(threads, user.id)
    }
  }, [threads, user?.id])

  // Keyboard shortcut: Ctrl+K / Cmd+K
  useEffect(() => {
    if (!user || !token) return
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((open) => !open)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [user, token])

  const refreshHealth = useCallback(async () => {
    setHealth((prev) => ({ ...prev, checking: true }))
    const status = await checkHealth()
    setHealth({ ...status, checking: false })
  }, [])

  useEffect(() => {
    refreshHealth()
    const interval = setInterval(refreshHealth, 30000)
    return () => clearInterval(interval)
  }, [refreshHealth])

  const activeThread = useMemo(
    () => threads.find((t) => t.id === activeThreadId) || null,
    [threads, activeThreadId]
  )

  const activeMessages = activeThread?.messages || []

  // Scroll to bottom when messages update
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: isGenerating ? 'smooth' : 'auto', block: 'end' })
  }, [activeMessages.length, isGenerating])

  // Deduplicated sources across active thread
  const threadSources = useMemo(() => {
    const map = new Map()
    for (const msg of activeMessages) {
      if (msg.role === 'assistant' && Array.isArray(msg.sources)) {
        for (const s of msg.sources) {
          if (s?.url && !map.has(s.url)) {
            map.set(s.url, s)
          }
        }
      }
    }
    return Array.from(map.values())
  }, [activeMessages])

  const displayedSources = focusedSources || threadSources

  const updateThread = useCallback((threadId, updater) => {
    setThreads((prev) => prev.map((t) => (t.id === threadId ? updater(t) : t)))
  }, [])

  const handleNewThread = useCallback(() => {
    abortRef.current?.abort()
    setIsGenerating(false)
    setActiveNode(null)
    setFocusedSources(null)

    const existingEmpty = threads.find((t) => (t.messages?.length || 0) === 0)
    if (existingEmpty) {
      setActiveThreadId(existingEmpty.id)
      return
    }
    const fresh = createThread()
    setThreads((prev) => [fresh, ...prev])
    setActiveThreadId(fresh.id)
  }, [threads])

  const handleDeleteThread = useCallback((threadId) => {
    setThreads((prev) => {
      const next = prev.filter((t) => t.id !== threadId)
      if (next.length === 0) {
        const fresh = createThread()
        setActiveThreadId(fresh.id)
        return [fresh]
      }
      if (threadId === activeThreadId) {
        setActiveThreadId(next[0].id)
      }
      return next
    })
  }, [activeThreadId])

  const handleTogglePin = useCallback((threadId) => {
    updateThread(threadId, (t) => ({ ...t, pinned: !t.pinned }))
  }, [updateThread])

  const handleRenameThread = useCallback((threadId, title) => {
    updateThread(threadId, (t) => ({ ...t, title, updatedAt: Date.now() }))
  }, [updateThread])

  const handleStop = useCallback(() => {
    abortRef.current?.abort()
    abortRef.current = null
    setIsGenerating(false)
    setActiveNode(null)
  }, [])

  const runQuery = useCallback(
    async (rawQuery, overrideMode = null, targetThreadId = null) => {
      const query = rawQuery.trim()
      if (!query || isGenerating) return

      const chosenMode = overrideMode || mode
      if (overrideMode && overrideMode !== mode) {
        setMode(overrideMode)
      }

      let threadId = targetThreadId || activeThreadId
      if (!threadId) {
        const fresh = createThread(deriveTitle(query))
        setThreads((prev) => [fresh, ...prev])
        setActiveThreadId(fresh.id)
        threadId = fresh.id
      }

      const currentThread = threads.find((t) => t.id === threadId)
      const historyPayload = (currentThread?.messages || [])
        .filter((m) => m.status !== 'error' && m.content)
        .slice(-10)
        .map((m) => ({ role: m.role, content: m.content }))

      const now = Date.now()
      const userMsg = {
        id: `u-${now}`,
        role: 'user',
        content: query,
        mode: chosenMode,
        createdAt: now,
      }
      const assistantId = `a-${now + 1}`
      const assistantMsg = {
        id: assistantId,
        role: 'assistant',
        content: '',
        status: 'streaming',
        liveStatus: 'Connecting to ResearchX LangGraph...',
        sources: [],
        trace: [],
        meta: { mode: chosenMode },
        createdAt: now + 1,
      }

      setInput('')
      setFocusedSources(null)
      setIsGenerating(true)
      setActiveNode('start')

      updateThread(threadId, (t) => ({
        ...t,
        title: (t.messages?.length || 0) === 0 ? deriveTitle(query) : t.title,
        updatedAt: Date.now(),
        messages: [...(t.messages || []), userMsg, assistantMsg],
      }))

      const controller = new AbortController()
      abortRef.current = controller

      const patchAssistant = (patcher) => {
        updateThread(threadId, (t) => ({
          ...t,
          updatedAt: Date.now(),
          messages: (t.messages || []).map((m) => (m.id === assistantId ? patcher(m) : m)),
        }))
      }

      try {
        const result = await streamResearch({
          query,
          history: historyPayload,
          mode: chosenMode,
          token,
          signal: controller.signal,
          onEvent: (event, payload) => {
            if (event === 'status') {
              setActiveNode(payload?.node || 'llm')
              patchAssistant((m) => ({
                ...m,
                liveStatus: payload?.label || m.liveStatus,
              }))
            } else if (event === 'trace') {
              patchAssistant((m) => ({
                ...m,
                trace: [...(m.trace || []), payload],
              }))
            } else if (event === 'sources') {
              patchAssistant((m) => ({
                ...m,
                sources: Array.isArray(payload?.sources) ? payload.sources : m.sources,
              }))
            } else if (event === 'final') {
              setActiveNode(null)
              patchAssistant((m) => ({
                ...m,
                status: 'done',
                content: payload?.response || 'No response returned from the agent.',
                sources: Array.isArray(payload?.sources) ? payload.sources : m.sources,
                trace: Array.isArray(payload?.trace) ? payload.trace : m.trace,
                meta: payload?.meta || m.meta,
                liveStatus: '',
              }))
            }
          },
        })

        if (result && !result.response) {
          patchAssistant((m) => ({
            ...m,
            status: 'done',
            content: m.content || 'The agent finished without returning text. Please try rephrasing your question.',
            liveStatus: '',
          }))
        }
      } catch (err) {
        if (err?.status === 401) {
          handleLogout(err.message || 'Your session has expired. Please sign in again.')
          return
        }
        if (err?.name === 'AbortError') {
          patchAssistant((m) => ({
            ...m,
            status: 'done',
            content: m.content || '_Generation stopped by user._',
            liveStatus: '',
          }))
        } else {
          patchAssistant((m) => ({
            ...m,
            status: 'error',
            error: err?.message || 'Unable to connect to ResearchX backend.',
            liveStatus: '',
          }))
          refreshHealth()
        }
      } finally {
        abortRef.current = null
        setIsGenerating(false)
        setActiveNode(null)
      }
    },
    [activeThreadId, handleLogout, isGenerating, mode, refreshHealth, threads, token, updateThread]
  )

  const handleRetryFromAssistant = useCallback(
    (assistantIndex) => {
      if (!activeThread || isGenerating) return
      const priorUser = [...activeThread.messages]
        .slice(0, assistantIndex)
        .reverse()
        .find((m) => m.role === 'user')
      if (!priorUser) return

      updateThread(activeThread.id, (t) => ({
        ...t,
        messages: t.messages.slice(0, assistantIndex - 1),
      }))
      setTimeout(() => runQuery(priorUser.content, priorUser.mode || mode, activeThread.id), 40)
    },
    [activeThread, isGenerating, mode, runQuery, updateThread]
  )

  const handleExportMarkdown = () => {
    if (!activeThread || activeMessages.length === 0) return
    const lines = [`# ${activeThread.title}\n`, `_Exported from ResearchX — ${new Date().toLocaleString()}_\n`]
    for (const msg of activeMessages) {
      if (msg.role === 'user') {
        lines.push(`\n## You\n\n${msg.content}\n`)
      } else {
        lines.push(`\n## ResearchX\n\n${msg.content || ''}\n`)
        if (msg.sources?.length) {
          lines.push('\n### Sources\n')
          msg.sources.forEach((s, i) => {
            lines.push(`${i + 1}. [${s.title}](${s.url})`)
          })
          lines.push('')
        }
      }
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${activeThread.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48) || 'researchx-brief'}.md`
    a.click()
    URL.revokeObjectURL(url)
  }

  const openSourcesDrawer = (specificSources = null) => {
    setFocusedSources(specificSources)
    setInspectorTab('sources')
    setInspectorOpen(true)
  }

  const openGraphDrawer = () => {
    setFocusedSources(null)
    setInspectorTab('graph')
    setInspectorOpen(true)
  }

  const lastAssistantIdx = (() => {
    for (let i = activeMessages.length - 1; i >= 0; i--) {
      if (activeMessages[i].role === 'assistant') return i
    }
    return -1
  })()

  if (authChecking) {
    return (
      <MotionConfig reducedMotion="user">
        <div
          className="h-screen w-screen flex flex-col items-center justify-center gap-4 bg-dot-grid"
          style={{ backgroundColor: 'var(--bg-canvas)' }}
        >
          <ResearchOrb size="md" active />
          <p className="text-[13px] font-medium shimmer-text">Verifying your session...</p>
        </div>
      </MotionConfig>
    )
  }

  if (!token || !user) {
    return (
      <MotionConfig reducedMotion="user">
        <AuthScreen
          onAuthenticated={handleAuthenticated}
          initialMessage={authMessage}
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          health={health}
        />
      </MotionConfig>
    )
  }

  return (
    <MotionConfig reducedMotion="user">
      <div
        className="h-screen w-screen flex overflow-hidden relative bg-dot-grid"
        style={{ backgroundColor: 'var(--bg-canvas)' }}
      >
        {/* Ambient aurora glow backdrop */}
        <div className="aurora-backdrop fixed inset-0 pointer-events-none" aria-hidden="true" />

        {/* Left Sidebar */}
        <div className="relative z-10 h-full">
          <Sidebar
            threads={threads}
            activeThreadId={activeThreadId}
            onSelectThread={(id) => {
              setFocusedSources(null)
              setActiveThreadId(id)
            }}
            onNewThread={handleNewThread}
            onDeleteThread={handleDeleteThread}
            onTogglePin={handleTogglePin}
            onRenameThread={handleRenameThread}
            health={health}
            onRefreshHealth={refreshHealth}
            theme={theme}
            onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            onOpenCommandPalette={() => setPaletteOpen(true)}
            isMobileOpen={mobileSidebarOpen}
            onCloseMobile={() => setMobileSidebarOpen(false)}
            user={user}
            onLogout={() => handleLogout('')}
          />
        </div>

        {/* Main Chat Workspace */}
        <main className="relative z-10 flex-1 min-w-0 h-full flex flex-col">
          {/* Top Glass Header */}
          <header
            className="h-14 px-3 sm:px-5 flex items-center justify-between gap-3 border-b glass-panel shrink-0"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(true)}
                className="p-2 rounded-xl lg:hidden hover:bg-white/10 transition-colors cursor-pointer"
                style={{ color: 'var(--text-secondary)' }}
                aria-label="Open sidebar"
              >
                <Menu className="w-4 h-4" />
              </button>

              <div className="min-w-0">
                <h2
                  className="text-[14px] font-semibold truncate"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {activeThread?.messages?.length ? activeThread.title : 'Research Studio'}
                </h2>
              </div>

              {isGenerating && (
                <span
                  className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-medium px-2 py-0.5 rounded-full border shrink-0"
                  style={{
                    background: 'var(--accent-cyan-soft)',
                    borderColor: 'rgba(34, 211, 238, 0.25)',
                    color: 'var(--accent-cyan)',
                  }}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
                  Researching
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {activeMessages.length > 0 && (
                <button
                  type="button"
                  onClick={handleExportMarkdown}
                  title="Export research brief as Markdown"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[12px] font-medium transition-colors hover:brightness-110 cursor-pointer"
                  style={{
                    background: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <Download className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Export</span>
                </button>
              )}

              <button
                type="button"
                onClick={openGraphDrawer}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[12px] font-medium transition-colors hover:brightness-110 cursor-pointer"
                style={{
                  background:
                    inspectorOpen && inspectorTab === 'graph'
                      ? 'var(--accent-indigo-soft)'
                      : 'var(--bg-surface)',
                  borderColor:
                    inspectorOpen && inspectorTab === 'graph'
                      ? 'var(--border-accent)'
                      : 'var(--border-subtle)',
                  color:
                    inspectorOpen && inspectorTab === 'graph'
                      ? 'var(--accent-indigo)'
                      : 'var(--text-secondary)',
                }}
              >
                <GitBranch className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Graph</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (inspectorOpen && inspectorTab === 'sources' && !focusedSources) {
                    setInspectorOpen(false)
                  } else {
                    openSourcesDrawer(null)
                  }
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[12px] font-medium transition-colors hover:brightness-110 cursor-pointer"
                style={{
                  background:
                    inspectorOpen && inspectorTab === 'sources'
                      ? 'var(--accent-cyan-soft)'
                      : 'var(--bg-surface)',
                  borderColor:
                    inspectorOpen && inspectorTab === 'sources'
                      ? 'rgba(34,211,238,0.35)'
                      : 'var(--border-subtle)',
                  color:
                    inspectorOpen && inspectorTab === 'sources'
                      ? 'var(--accent-cyan)'
                      : 'var(--text-secondary)',
                }}
              >
                {inspectorOpen && inspectorTab === 'sources' ? (
                  <PanelRightClose className="w-3.5 h-3.5" />
                ) : (
                  <Library className="w-3.5 h-3.5" />
                )}
                <span className="hidden sm:inline">
                  Sources{threadSources.length ? ` (${threadSources.length})` : ''}
                </span>
              </button>

              <button
                type="button"
                onClick={handleNewThread}
                title="New research thread"
                className="p-1.5 rounded-xl border lg:hidden hover:brightness-110 transition-colors cursor-pointer"
                style={{
                  background: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-secondary)',
                }}
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </header>

          {/* Messages / Welcome viewport */}
          {activeMessages.length === 0 ? (
            <WelcomeScreen
              health={health}
              onOpenGraph={openGraphDrawer}
              onSelectPrompt={(prompt, promptMode) => runQuery(prompt, promptMode)}
            />
          ) : (
            <div className="flex-1 overflow-y-auto custom-scroll px-3 sm:px-6 py-6">
              <div className="max-w-3xl mx-auto space-y-7 pb-4">
                {activeMessages.map((msg, idx) => (
                  <MessageBubble
                    key={msg.id}
                    message={msg}
                    isLastAssistant={idx === lastAssistantIdx}
                    onOpenSources={(sources) => openSourcesDrawer(sources)}
                    onRetry={
                      msg.role === 'assistant' ? () => handleRetryFromAssistant(idx) : undefined
                    }
                  />
                ))}
                <div ref={messagesEndRef} />
              </div>
            </div>
          )}

          {/* Floating Bottom Composer */}
          <Composer
            value={input}
            onChange={setInput}
            onSubmit={() => runQuery(input)}
            onStop={handleStop}
            isGenerating={isGenerating}
            mode={mode}
            onModeChange={setMode}
            disabled={false}
          />
        </main>

        {/* Right Sliding Inspector Drawer (Sources + Live Agent Graph) */}
        <div className="relative z-20 h-full">
          <InspectorDrawer
            isOpen={inspectorOpen}
            activeTab={inspectorTab}
            onTabChange={(tab) => {
              setInspectorTab(tab)
              if (tab === 'sources') setFocusedSources(null)
            }}
            onClose={() => setInspectorOpen(false)}
            sources={displayedSources}
            activeNode={activeNode}
            isGenerating={isGenerating}
            health={health}
          />
        </div>

        {/* Ctrl+K Command Palette */}
        <CommandPalette
          isOpen={paletteOpen}
          onClose={() => setPaletteOpen(false)}
          threads={threads}
          onSelectThread={(id) => {
            setFocusedSources(null)
            setActiveThreadId(id)
          }}
          onNewThread={handleNewThread}
          onRunPrompt={(prompt, promptMode) => runQuery(prompt, promptMode)}
          onOpenGraph={openGraphDrawer}
          onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          theme={theme}
        />
      </div>
    </MotionConfig>
  )
}
