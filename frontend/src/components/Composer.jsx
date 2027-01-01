import { useEffect, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowUp, Compass, CornerDownLeft, Sparkles, Square, Zap } from 'lucide-react'
import { RESEARCH_MODES } from '../lib/constants'

const MODE_ICONS = {
  Zap,
  Compass,
  Sparkles,
}

export default function Composer({
  value,
  onChange,
  onSubmit,
  onStop,
  isGenerating,
  mode,
  onModeChange,
  disabled,
}) {
  const textareaRef = useRef(null)

  useEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 176)}px`
  }, [value])

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      if (!isGenerating && value.trim()) {
        onSubmit()
      }
    }
  }

  const canSend = value.trim().length > 0 && !disabled

  return (
    <div className="px-3 sm:px-6 pb-4 pt-2 shrink-0">
      <div className="max-w-3xl mx-auto">
        <div
          className="relative rounded-2xl border transition-all duration-200 focus-within:border-indigo-500/55"
          style={{
            background: 'var(--bg-composer)',
            borderColor: 'var(--border-strong)',
            boxShadow: 'var(--shadow-floating)',
            backdropFilter: 'blur(20px) saturate(150%)',
          }}
        >
          {/* Mode selector bar */}
          <div
            className="flex items-center justify-between gap-2 px-3 pt-2.5 pb-1.5 border-b"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <div className="flex items-center gap-1 overflow-x-auto">
              {RESEARCH_MODES.map((m) => {
                const Icon = MODE_ICONS[m.icon] || Compass
                const active = mode === m.id
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onModeChange(m.id)}
                    title={m.description}
                    className="relative inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11.5px] font-medium transition-colors cursor-pointer whitespace-nowrap"
                    style={{
                      color: active ? '#ffffff' : 'var(--text-muted)',
                    }}
                  >
                    {active && (
                      <motion.span
                        layoutId="composer-mode-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-lg"
                        style={{
                          background: 'linear-gradient(135deg, #4f46e5, #0891b2)',
                        }}
                      />
                    )}
                    <Icon className="relative w-3 h-3" />
                    <span className="relative">{m.label}</span>
                  </button>
                )
              })}
            </div>

            <span className="hidden sm:inline text-[11px] font-mono" style={{ color: 'var(--text-muted)' }}>
              {value.length > 0 ? `${value.length} chars` : 'webSearch + fetch_url'}
            </span>
          </div>

          {/* Textarea row */}
          <div className="flex items-end gap-2 px-3.5 py-3">
            <textarea
              ref={textareaRef}
              rows={1}
              value={value}
              onChange={(e) => onChange(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask anything to research deeply across the live web..."
              className="flex-1 resize-none bg-transparent outline-none text-[14.5px] leading-relaxed max-h-44 custom-scroll placeholder:opacity-55"
              style={{ color: 'var(--text-primary)' }}
            />

            <AnimatePresence mode="wait" initial={false}>
              {isGenerating ? (
                <motion.button
                  key="stop"
                  type="button"
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.8, opacity: 0 }}
                  transition={{ duration: 0.14 }}
                  onClick={onStop}
                  title="Stop generation"
                  className="h-9 w-9 rounded-xl flex items-center justify-center shrink-0 cursor-pointer transition-colors bg-rose-500 hover:bg-rose-400 text-white shadow-lg"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                </motion.button>
              ) : (
                <motion.button
                  key="send"
                  type="button"
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.8, opacity: 0 }}
                  transition={{ duration: 0.14 }}
                  disabled={!canSend}
                  onClick={onSubmit}
                  title="Send message"
                  className="h-9 w-9 rounded-xl flex items-center justify-center shrink-0 transition-all cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed text-white"
                  style={{
                    background: canSend
                      ? 'linear-gradient(135deg, #4f46e5, #0891b2)'
                      : 'var(--bg-surface-elevated)',
                    boxShadow: canSend ? '0 8px 18px -6px rgba(79,70,229,0.75)' : 'none',
                  }}
                >
                  <ArrowUp className="w-4 h-4 stroke-[2.4]" />
                </motion.button>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Subtle footer hint */}
       
      </div>
    </div>
  )
}
