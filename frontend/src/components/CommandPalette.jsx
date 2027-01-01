import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  GitBranch,
  MessageSquare,
  Moon,
  Plus,
  Search,
  Sparkles,
  Sun,
} from 'lucide-react'
import { STARTER_PROMPTS } from '../lib/constants'

export default function CommandPalette({
  isOpen,
  onClose,
  threads,
  onSelectThread,
  onNewThread,
  onRunPrompt,
  onOpenGraph,
  onToggleTheme,
  theme,
}) {
  const [query, setQuery] = useState('')

  useEffect(() => {
    if (isOpen) setQuery('')
  }, [isOpen])

  useEffect(() => {
    if (!isOpen) return
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [isOpen, onClose])

  const actions = useMemo(() => {
    const base = [
      {
        id: 'new',
        label: 'Start new research thread',
        group: 'Actions',
        icon: Plus,
        run: onNewThread,
      },
      {
        id: 'graph',
        label: 'Inspect live LangGraph Agent Graph',
        group: 'Actions',
        icon: GitBranch,
        run: onOpenGraph,
      },
      {
        id: 'theme',
        label: `Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`,
        group: 'Actions',
        icon: theme === 'dark' ? Sun : Moon,
        run: onToggleTheme,
      },
      ...STARTER_PROMPTS.map((p) => ({
        id: `prompt-${p.id}`,
        label: p.title,
        subtitle: p.category,
        group: 'Templates',
        icon: Sparkles,
        run: () => onRunPrompt(p.prompt, p.mode),
      })),
      ...threads.slice(0, 10).map((t) => ({
        id: `thread-${t.id}`,
        label: t.title,
        group: 'Recent Threads',
        icon: MessageSquare,
        run: () => onSelectThread(t.id),
      })),
    ]

    const q = query.trim().toLowerCase()
    if (!q) return base
    return base.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.subtitle?.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q)
    )
  }, [query, threads, theme, onNewThread, onOpenGraph, onToggleTheme, onRunPrompt, onSelectThread])

  const grouped = useMemo(() => {
    const map = new Map()
    for (const item of actions) {
      if (!map.has(item.group)) map.set(item.group, [])
      map.get(item.group).push(item)
    }
    return Array.from(map.entries())
  }, [actions])

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/65 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -8 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full max-w-lg rounded-2xl border overflow-hidden shadow-2xl"
            style={{
              background: 'var(--bg-surface)',
              borderColor: 'var(--border-strong)',
            }}
          >
            <div
              className="flex items-center gap-3 px-4 py-3.5 border-b"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <Search className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-cyan)' }} />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to thread, run template, or trigger action..."
                className="flex-1 bg-transparent text-[14px] outline-none placeholder:opacity-55"
                style={{ color: 'var(--text-primary)' }}
              />
              <kbd
                className="text-[10.5px] font-mono px-1.5 py-0.5 rounded border"
                style={{
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-muted)',
                }}
              >
                ESC
              </kbd>
            </div>

            <div className="max-h-[56vh] overflow-y-auto custom-scroll p-2 space-y-3">
              {grouped.length === 0 ? (
                <p className="py-8 text-center text-[13px]" style={{ color: 'var(--text-muted)' }}>
                  No commands match &ldquo;{query}&rdquo;
                </p>
              ) : (
                grouped.map(([groupName, items]) => (
                  <div key={groupName}>
                    <p
                      className="px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-wider"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {groupName}
                    </p>
                    <div className="space-y-0.5">
                      {items.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            item.run()
                            onClose()
                          }}
                          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-colors hover:bg-indigo-500/12 cursor-pointer"
                        >
                          <item.icon className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-indigo)' }} />
                          <span className="text-[13.5px] font-medium truncate flex-1" style={{ color: 'var(--text-primary)' }}>
                            {item.label}
                          </span>
                          {item.subtitle && (
                            <span
                              className="text-[10.5px] px-2 py-0.5 rounded-full"
                              style={{
                                background: 'var(--bg-surface-elevated)',
                                color: 'var(--text-muted)',
                              }}
                            >
                              {item.subtitle}
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
