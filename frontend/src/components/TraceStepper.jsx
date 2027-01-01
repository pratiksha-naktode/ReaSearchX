import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertCircle,
  Brain,
  CheckCircle2,
  ChevronDown,
  FileText,
  Globe2,
  Loader2,
  Search,
} from 'lucide-react'
import { formatLatency, getDomain } from '../lib/constants'

export default function TraceStepper({ trace = [], isStreaming = false, liveStatus = '', meta = null }) {
  const [expanded, setExpanded] = useState(false)

  const searchCalls = trace.filter((s) => s.type === 'tool_call' && s.tool === 'webSearch')
  const fetchCalls = trace.filter((s) => s.type === 'tool_call' && s.tool === 'fetch_url')
  const searchResults = trace.filter((s) => s.type === 'tool_result' && s.tool === 'webSearch')
  const totalResults = searchResults.reduce((acc, s) => acc + (s.count || 0), 0)

  if (!isStreaming && trace.length === 0) return null

  const summaryParts = []
  if (searchCalls.length > 0) {
    summaryParts.push(`${searchCalls.length} ${searchCalls.length === 1 ? 'search' : 'searches'}`)
  }
  if (fetchCalls.length > 0) {
    summaryParts.push(`${fetchCalls.length} ${fetchCalls.length === 1 ? 'page read' : 'pages read'}`)
  }
  if (totalResults > 0) {
    summaryParts.push(`${totalResults} hits`)
  }
  if (meta?.latencyMs) {
    summaryParts.push(formatLatency(meta.latencyMs))
  }

  return (
    <div className="mb-3">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="w-full sm:w-auto inline-flex items-center justify-between sm:justify-start gap-2.5 px-3 py-1.5 rounded-xl border text-[12px] transition-all cursor-pointer hover:brightness-110"
        style={{
          background: isStreaming ? 'var(--accent-indigo-soft)' : 'var(--bg-surface)',
          borderColor: isStreaming ? 'var(--border-accent)' : 'var(--border-subtle)',
          color: 'var(--text-secondary)',
        }}
      >
        <span className="flex items-center gap-2 min-w-0">
          {isStreaming ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" style={{ color: 'var(--accent-cyan)' }} />
          ) : (
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent-emerald)' }} />
          )}

          {isStreaming ? (
            <span className="font-medium shimmer-text truncate">
              {liveStatus || 'Reasoning with LangGraph agent...'}
            </span>
          ) : (
            <span className="font-medium truncate" style={{ color: 'var(--text-secondary)' }}>
              {summaryParts.length > 0 ? summaryParts.join(' · ') : 'Agent completed'}
            </span>
          )}
        </span>

        <ChevronDown
          className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
          style={{ color: 'var(--text-muted)' }}
        />
      </button>

      <AnimatePresence initial={false}>
        {(expanded || (isStreaming && trace.length > 0)) && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div
              className="mt-2 p-3 rounded-xl border space-y-2"
              style={{
                background: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              {trace.length === 0 ? (
                <div className="flex items-center gap-2 text-[12px]" style={{ color: 'var(--text-muted)' }}>
                  <Brain className="w-3.5 h-3.5" style={{ color: 'var(--accent-indigo)' }} />
                  <span>Starting LangGraph state machine...</span>
                </div>
              ) : (
                trace.map((step, idx) => {
                  const isError = Boolean(step.error)
                  let Icon = Brain
                  let iconColor = 'var(--accent-indigo)'
                  let label = ''
                  let detail = ''

                  if (step.type === 'llm') {
                    Icon = Brain
                    iconColor = 'var(--accent-indigo)'
                    label =
                      step.action === 'planning'
                        ? `LLM planned ${step.toolCount} tool ${step.toolCount === 1 ? 'call' : 'calls'}`
                        : 'Synthesizing final answer'
                  } else if (step.type === 'tool_call' && step.tool === 'webSearch') {
                    Icon = Search
                    iconColor = 'var(--accent-cyan)'
                    label = 'Searching web'
                    detail = step.args?.query || ''
                  } else if (step.type === 'tool_call' && step.tool === 'fetch_url') {
                    Icon = FileText
                    iconColor = 'var(--accent-amber)'
                    label = 'Reading webpage'
                    detail = getDomain(step.args?.url || '') || step.args?.url || ''
                  } else if (step.type === 'tool_result' && step.tool === 'webSearch') {
                    Icon = isError ? AlertCircle : Globe2
                    iconColor = isError ? 'var(--accent-rose)' : 'var(--accent-emerald)'
                    label = isError ? 'Search error' : `Found ${step.count || 0} web results`
                    detail = step.error || (step.latencyMs ? formatLatency(step.latencyMs) : step.query)
                  } else if (step.type === 'tool_result' && step.tool === 'fetch_url') {
                    Icon = isError ? AlertCircle : CheckCircle2
                    iconColor = isError ? 'var(--accent-rose)' : 'var(--accent-emerald)'
                    label = isError ? 'Could not read URL' : 'Extracted Markdown page'
                    detail = step.error || step.title || getDomain(step.url || '')
                  }

                  return (
                    <motion.div
                      key={step.id || idx}
                      initial={{ opacity: 0, x: -6 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.18 }}
                      className="flex items-start gap-2.5 text-[12px]"
                    >
                      <div className="mt-0.5 shrink-0">
                        <Icon className="w-3.5 h-3.5" style={{ color: iconColor }} />
                      </div>
                      <div className="min-w-0 flex-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                        <span className="font-medium" style={{ color: 'var(--text-primary)' }}>
                          {label}
                        </span>
                        {detail && (
                          <span
                            className="font-mono text-[11px] truncate max-w-full px-1.5 py-0.5 rounded-md"
                            style={{
                              background: 'var(--bg-surface-elevated)',
                              color: isError ? 'var(--accent-rose)' : 'var(--text-muted)',
                            }}
                          >
                            {detail}
                          </span>
                        )}
                      </div>
                      {typeof step.timestamp === 'number' && (
                        <span
                          className="text-[10.5px] font-mono shrink-0"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {formatLatency(step.timestamp)}
                        </span>
                      )}
                    </motion.div>
                  )
                })
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
