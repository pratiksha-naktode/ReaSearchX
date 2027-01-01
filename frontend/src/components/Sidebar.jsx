import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Check,
  LogOut,
  MessageSquare,
  Moon,
  PanelLeftClose,
  Pin,
  Plus,
  Search,
  Sparkles,
  Sun,
  Trash2,
  X,
  Pencil,
} from 'lucide-react'
import ResearchOrb from './ResearchOrb'
import { formatLatency, formatRelativeTime } from '../lib/constants'

export default function Sidebar({
  threads,
  activeThreadId,
  onSelectThread,
  onNewThread,
  onDeleteThread,
  onTogglePin,
  onRenameThread,
  health,
  onRefreshHealth,
  theme,
  onToggleTheme,
  onOpenCommandPalette,
  onCloseMobile,
  isMobileOpen,
  user,
  onLogout,
}) {
  const [searchQuery, setSearchQuery] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [editValue, setEditValue] = useState('')
  const [refreshing, setRefreshing] = useState(false)

  const filteredThreads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const base = [...threads].sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1
      return (b.updatedAt || 0) - (a.updatedAt || 0)
    })
    if (!q) return base
    return base.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.messages?.some((m) => m.content?.toLowerCase().includes(q))
    )
  }, [threads, searchQuery])

  const pinnedThreads = filteredThreads.filter((t) => t.pinned)
  const recentThreads = filteredThreads.filter((t) => !t.pinned)

  const startRename = (thread, e) => {
    e.stopPropagation()
    setEditingId(thread.id)
    setEditValue(thread.title)
  }

  const commitRename = (threadId) => {
    if (editValue.trim()) {
      onRenameThread(threadId, editValue.trim())
    }
    setEditingId(null)
  }

  const handleHealthClick = async () => {
    setRefreshing(true)
    await onRefreshHealth()
    setTimeout(() => setRefreshing(false), 380)
  }

  const renderThreadItem = (thread) => {
    const active = thread.id === activeThreadId
    const isEditing = editingId === thread.id
    const msgCount = thread.messages?.filter((m) => m.role === 'user').length || 0

    return (
      <motion.div
        key={thread.id}
        layout
        initial={{ opacity: 0, x: -8 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: -12, height: 0 }}
        transition={{ duration: 0.18 }}
        onClick={() => {
          onSelectThread(thread.id)
          onCloseMobile?.()
        }}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            onSelectThread(thread.id)
            onCloseMobile?.()
          }
        }}
        className="group relative flex items-center gap-2.5 px-2.5 py-2 rounded-xl cursor-pointer transition-colors"
        style={{
          background: active ? 'var(--accent-indigo-soft)' : 'transparent',
          border: `1px solid ${active ? 'var(--border-accent)' : 'transparent'}`,
        }}
      >
        <div
          className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors"
          style={{
            background: active ? 'var(--accent-indigo)' : 'var(--bg-surface-elevated)',
            color: active ? '#fff' : 'var(--text-muted)',
          }}
        >
          {thread.pinned ? <Pin className="w-3.5 h-3.5" /> : <MessageSquare className="w-3.5 h-3.5" />}
        </div>

        <div className="min-w-0 flex-1">
          {isEditing ? (
            <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
              <input
                autoFocus
                value={editValue}
                onChange={(e) => setEditValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitRename(thread.id)
                  if (e.key === 'Escape') setEditingId(null)
                }}
                onBlur={() => commitRename(thread.id)}
                className="w-full text-[13px] px-1.5 py-0.5 rounded bg-transparent border outline-none"
                style={{
                  borderColor: 'var(--accent-indigo)',
                  color: 'var(--text-primary)',
                }}
              />
              <button
                type="button"
                onClick={() => commitRename(thread.id)}
                className="p-0.5 rounded hover:opacity-80"
                style={{ color: 'var(--accent-emerald)' }}
              >
                <Check className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <>
              <p
                className="text-[13px] font-medium truncate leading-snug"
                style={{ color: active ? 'var(--text-primary)' : 'var(--text-secondary)' }}
              >
                {thread.title}
              </p>
              <p className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                {msgCount > 0 ? `${msgCount} ${msgCount === 1 ? 'query' : 'queries'} · ` : ''}
                {formatRelativeTime(thread.updatedAt)}
              </p>
            </>
          )}
        </div>

        {!isEditing && (
          <div className="opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              title={thread.pinned ? 'Unpin' : 'Pin'}
              onClick={(e) => {
                e.stopPropagation()
                onTogglePin(thread.id)
              }}
              className="p-1 rounded-md hover:bg-white/10 transition-colors"
              style={{ color: thread.pinned ? 'var(--accent-cyan)' : 'var(--text-muted)' }}
            >
              <Pin className="w-3 h-3" />
            </button>
            <button
              type="button"
              title="Rename"
              onClick={(e) => startRename(thread, e)}
              className="p-1 rounded-md hover:bg-white/10 transition-colors"
              style={{ color: 'var(--text-muted)' }}
            >
              <Pencil className="w-3 h-3" />
            </button>
            <button
              type="button"
              title="Delete thread"
              onClick={(e) => {
                e.stopPropagation()
                onDeleteThread(thread.id)
              }}
              className="p-1 rounded-md hover:bg-rose-500/15 transition-colors"
              style={{ color: 'var(--accent-rose)' }}
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        )}
      </motion.div>
    )
  }

  const sidebarContent = (
    <div
      className="h-full flex flex-col w-[276px] border-r select-none"
      style={{
        background: 'var(--bg-sidebar)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      {/* Brand header */}
      <div className="px-4 pt-4 pb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <ResearchOrb size="sm" active={health?.online} />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-[15px] font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
                Research<span className="text-gradient-brand">X</span>
              </span>
              <span
                className="text-[9.5px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded-full"
                style={{
                  background: 'var(--accent-cyan-soft)',
                  color: 'var(--accent-cyan)',
                }}
              >
                Agent
              </span>
            </div>
            <p className="text-[10.5px] truncate" style={{ color: 'var(--text-muted)' }}>
              LangGraph · Gemini · Ateve
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onCloseMobile}
          className="p-1.5 rounded-lg lg:hidden transition-colors hover:bg-white/10"
          style={{ color: 'var(--text-muted)' }}
          aria-label="Close sidebar"
        >
          <PanelLeftClose className="w-4 h-4" />
        </button>
      </div>

      {/* Primary New Research CTA */}
      <div className="px-3 pb-2.5 space-y-2">
        <motion.button
          whileTap={{ scale: 0.98 }}
          type="button"
          onClick={() => {
            onNewThread()
            onCloseMobile?.()
          }}
          className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-[13px] font-semibold text-white cursor-pointer transition-all hover:brightness-110"
          style={{
            background: 'linear-gradient(135deg, #4f46e5 0%, #2563eb 55%, #0891b2 100%)',
            boxShadow: '0 8px 20px -8px rgba(79,70,229,0.65)',
          }}
        >
          <span className="flex items-center gap-2">
            <Plus className="w-4 h-4" />
            New Research
          </span>
          <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/15 text-white/90">
            Ctrl K
          </kbd>
        </motion.button>

        
      </div>

      {/* Thread history list */}
      <div className="flex-1 overflow-y-auto custom-scroll px-2.5 py-1 space-y-4">
        {pinnedThreads.length > 0 && (
          <div>
            <p
              className="px-2.5 mb-1.5 text-[10.5px] font-semibold uppercase tracking-wider"
              style={{ color: 'var(--text-muted)' }}
            >
              Pinned
            </p>
            <div className="space-y-0.5">
              <AnimatePresence initial={false}>
                {pinnedThreads.map(renderThreadItem)}
              </AnimatePresence>
            </div>
          </div>
        )}

        <div>
          <p
            className="px-2.5 mb-1.5 text-[10.5px] font-semibold uppercase tracking-wider"
            style={{ color: 'var(--text-muted)' }}
          >
            {recentThreads.length > 0 ? 'Recent Sessions' : 'Sessions'}
          </p>
          {recentThreads.length === 0 ? (
            <div
              className="mx-1.5 p-3.5 rounded-xl border border-dashed text-center"
              style={{ borderColor: 'var(--border-strong)' }}
            >
              <Sparkles className="w-4 h-4 mx-auto mb-1.5" style={{ color: 'var(--text-muted)' }} />
              <p className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
                {searchQuery ? 'No matching threads' : 'Your research threads appear here'}
              </p>
            </div>
          ) : (
            <div className="space-y-0.5">
              <AnimatePresence initial={false}>
                {recentThreads.map(renderThreadItem)}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>

      {/* Footer: User Profile, Controls & Developer Credit */}
      <div
        className="mt-auto p-3 border-t space-y-2.5"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        {user && (
          <div
            className="flex items-center gap-2.5 p-2 rounded-xl border"
            style={{
              background: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[12px] font-bold text-white shrink-0"
              style={{ background: 'linear-gradient(135deg, #4f46e5, #0891b2)' }}
            >
              {(user.name || user.email || 'U')
                .split(/\s+/)
                .map((p) => p[0])
                .join('')
                .slice(0, 2)
                .toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[12.5px] font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                {user.name}
              </p>
              <p className="text-[10.5px] truncate" style={{ color: 'var(--text-muted)' }}>
                {user.email}
              </p>
            </div>
            <button
              type="button"
              onClick={onLogout}
              title="Sign out"
              className="p-1.5 rounded-lg hover:bg-rose-500/15 transition-colors cursor-pointer shrink-0"
              style={{ color: 'var(--text-muted)' }}
              aria-label="Sign out"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenCommandPalette}
            className="flex-1 flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[12px] font-medium transition-colors hover:brightness-110 cursor-pointer"
            style={{
              background: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-secondary)',
            }}
          >
            <Search className="w-3.5 h-3.5" />
            Quick Jump
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            className="p-1.5 rounded-lg border transition-colors hover:brightness-110 cursor-pointer"
            style={{
              background: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-secondary)',
            }}
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>

        <p className="pt-1 text-center text-xs tracking-wide" style={{ color: 'var(--text-muted)' }}>
          Developed by
          <span className="ml-1 font-semibold" style={{ color: 'var(--text-primary)' }}>
            Pratiksha
          </span>
        </p>
      </div>
    </div>
  )

  return (
    <>
      {/* Desktop persistent rail */}
      <aside className="hidden lg:block h-full shrink-0">{sidebarContent}</aside>

      {/* Mobile slide-over drawer */}
      <AnimatePresence>
        {isMobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onCloseMobile}
              className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs lg:hidden"
            />
            <motion.aside
              initial={{ x: -290 }}
              animate={{ x: 0 }}
              exit={{ x: -290 }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              className="fixed inset-y-0 left-0 z-50 lg:hidden shadow-2xl"
            >
              {sidebarContent}
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  )
}
