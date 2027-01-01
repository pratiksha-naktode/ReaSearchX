import { motion } from 'framer-motion'
import { ArrowUpRight, Compass, Globe2, Layers, Sparkles, Zap } from 'lucide-react'
import ResearchOrb from './ResearchOrb'
import { STARTER_PROMPTS } from '../lib/constants'

const ACCENT_STYLES = {
  indigo: {
    bg: 'rgba(99, 102, 241, 0.12)',
    color: '#818cf8',
    border: 'rgba(99, 102, 241, 0.25)',
  },
  cyan: {
    bg: 'rgba(34, 211, 238, 0.12)',
    color: '#22d3ee',
    border: 'rgba(34, 211, 238, 0.25)',
  },
  emerald: {
    bg: 'rgba(16, 185, 129, 0.12)',
    color: '#34d399',
    border: 'rgba(16, 185, 129, 0.25)',
  },
  amber: {
    bg: 'rgba(245, 158, 11, 0.12)',
    color: '#fbbf24',
    border: 'rgba(245, 158, 11, 0.25)',
  },
}

const CAPABILITIES = [
  { icon: Globe2, label: 'Live Ateve Web Search' },
  { icon: Layers, label: 'Full-Page Markdown Reader' },
  { icon: Compass, label: 'LangGraph Multi-Step Loop' },
  { icon: Zap, label: 'Real-Time Cited Synthesis' },
]

export default function WelcomeScreen({ onSelectPrompt, health, onOpenGraph }) {
  return (
    <div className="flex-1 overflow-y-auto custom-scroll flex flex-col items-center px-4 sm:px-6 py-4 sm:py-6">
      <div className="w-full max-w-3xl my-auto flex flex-col items-center text-center">
        {/* Hero orbital emblem */}
        <motion.div
          initial={{ opacity: 0, scale: 0.85, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="mb-3"
        >
          <ResearchOrb size="md" active={health?.online} />
        </motion.div>

        {/* Live pipeline pill */}
        <motion.button
          type="button"
          onClick={onOpenGraph}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08, duration: 0.45 }}
          className="group inline-flex items-center gap-2 px-3 py-1 rounded-full border text-[11px] font-medium mb-3 cursor-pointer transition-all hover:scale-[1.02]"
          style={{
            background: 'var(--bg-surface)',
            borderColor: 'var(--border-strong)',
            color: 'var(--text-secondary)',
          }}
        >
          <span
            className="w-1.5 h-1.5 rounded-full"
            style={{ background: health?.online ? 'var(--accent-emerald)' : 'var(--accent-amber)' }}
          />
          <span>
            {health?.online
              ? `Connected to ${health.model} · View Agent Graph`
              : 'Autonomous LangGraph Research Agent'}
          </span>
          <ArrowUpRight className="w-3.5 h-3.5 opacity-60 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
        </motion.button>

        {/* Editorial Headline */}
        <motion.h1
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.14, duration: 0.5 }}
          className="text-2xl sm:text-4xl lg:text-[42px] font-extrabold tracking-tight leading-[1.08] mb-2.5"
          style={{ color: 'var(--text-primary)' }}
        >
          Ask deeply. <span className="text-gradient-brand">Verify everything.</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.5 }}
          className="text-[13.5px] sm:text-[14.5px] max-w-xl leading-relaxed mb-4"
          style={{ color: 'var(--text-secondary)' }}
        >
          ResearchX autonomously searches the live web, reads full pages in Markdown,
          cross-checks evidence in a LangGraph loop, and returns structured, cited briefs.
        </motion.p>

        {/* Capability pills */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, duration: 0.45 }}
          className="flex flex-wrap items-center justify-center gap-1.5 mb-5"
        >
          {CAPABILITIES.map(({ icon: Icon, label }) => (
            <span
              key={label}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border"
              style={{
                background: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              <Icon className="w-3 h-3" style={{ color: 'var(--accent-cyan)' }} />
              {label}
            </span>
          ))}
        </motion.div>

        {/* Starter Research Prompt Cards */}
        <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left">
          {STARTER_PROMPTS.map((item, idx) => {
            const accent = ACCENT_STYLES[item.accent] || ACCENT_STYLES.indigo
            return (
              <motion.button
                key={item.id}
                type="button"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 + idx * 0.06, duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                whileHover={{ y: -2, transition: { duration: 0.18 } }}
                whileTap={{ scale: 0.985 }}
                onClick={() => onSelectPrompt(item.prompt, item.mode)}
                className="group relative p-3.5 rounded-2xl border text-left transition-all cursor-pointer overflow-hidden"
                style={{
                  background: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <div
                  className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"
                  style={{
                    background: `radial-gradient(280px 140px at 0% 0%, ${accent.bg}, transparent 70%)`,
                  }}
                />
                <div className="relative flex items-center justify-between gap-2 mb-2">
                  <span
                    className="inline-flex items-center gap-1 text-[10.5px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full border"
                    style={{
                      background: accent.bg,
                      color: accent.color,
                      borderColor: accent.border,
                    }}
                  >
                    <Sparkles className="w-2.5 h-2.5" />
                    {item.category}
                  </span>
                  <ArrowUpRight
                    className="w-4 h-4 opacity-40 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all"
                    style={{ color: accent.color }}
                  />
                </div>
                <p
                  className="relative text-[13.5px] font-semibold mb-1 leading-snug"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {item.title}
                </p>
                <p
                  className="relative text-[12px] leading-relaxed line-clamp-2"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {item.prompt}
                </p>
              </motion.button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
