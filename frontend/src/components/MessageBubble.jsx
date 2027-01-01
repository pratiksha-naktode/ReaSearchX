import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { motion } from 'framer-motion'
import {
  AlertTriangle,
  Check,
  Copy,
  ExternalLink,
  Globe2,
  Library,
  RotateCcw,
  ThumbsDown,
  ThumbsUp,
  Volume2,
  VolumeX,
} from 'lucide-react'
import ResearchOrb from './ResearchOrb'
import TraceStepper from './TraceStepper'
import { formatLatency, getDomain } from '../lib/constants'

function CodeBlock({ inline, className, children, ...props }) {
  const [copied, setCopied] = useState(false)
  const rawCode = String(children).replace(/\n$/, '')
  const match = /language-(\w+)/.exec(className || '')
  const lang = match?.[1] || ''

  if (inline) {
    return (
      <code className={className} {...props}>
        {children}
      </code>
    )
  }

  const handleCopy = () => {
    navigator.clipboard?.writeText(rawCode)
    setCopied(true)
    setTimeout(() => setCopied(false), 1600)
  }

  return (
    <div
      className="my-3.5 rounded-xl overflow-hidden border"
      style={{
        background: 'var(--code-bg)',
        borderColor: 'rgba(255,255,255,0.09)',
      }}
    >
      <div className="flex items-center justify-between px-3.5 py-2 border-b border-white/10 text-[11px] font-mono text-slate-400">
        <span>{lang || 'code'}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 hover:text-white transition-colors cursor-pointer"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="p-3.5 overflow-x-auto text-[12.5px] leading-relaxed font-mono text-slate-100 custom-scroll">
        <code className={className} {...props}>
          {rawCode}
        </code>
      </pre>
    </div>
  )
}

function SourcePill({ source }) {
  const domain = source.domain || getDomain(source.url)
  const [imgErr, setImgErr] = useState(false)

  return (
    <a
      href={source.url}
      target="_blank"
      rel="noopener noreferrer"
      title={source.snippet || source.title}
      className="group flex flex-col justify-between w-[206px] shrink-0 p-2.5 rounded-xl border transition-all hover:-translate-y-0.5 hover:border-indigo-500/40"
      style={{
        background: 'var(--bg-surface)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      <div className="flex items-center gap-1.5 mb-1.5">
        {source.favicon && !imgErr ? (
          <img
            src={source.favicon}
            alt=""
            className="w-3.5 h-3.5 rounded-xs shrink-0"
            onError={() => setImgErr(true)}
          />
        ) : (
          <Globe2 className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent-cyan)' }} />
        )}
        <span className="text-[11px] font-medium truncate" style={{ color: 'var(--text-muted)' }}>
          {domain || 'source'}
        </span>
        {source.fetched && (
          <span
            className="ml-auto text-[9px] font-semibold uppercase tracking-wide px-1 py-0.5 rounded"
            style={{
              background: 'var(--accent-cyan-soft)',
              color: 'var(--accent-cyan)',
            }}
          >
            Read
          </span>
        )}
      </div>
      <p
        className="text-[12px] font-medium leading-snug line-clamp-2 group-hover:text-indigo-400 transition-colors"
        style={{ color: 'var(--text-primary)' }}
      >
        {source.title}
      </p>
    </a>
  )
}

export default function MessageBubble({
  message,
  onRetry,
  onOpenSources,
  isLastAssistant,
}) {
  const [copied, setCopied] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const [feedback, setFeedback] = useState(null)

  const isUser = message.role === 'user'
  const isStreaming = message.status === 'streaming'
  const isError = message.status === 'error'
  const sources = Array.isArray(message.sources) ? message.sources : []

  const handleCopy = () => {
    navigator.clipboard?.writeText(message.content || '')
    setCopied(true)
    setTimeout(() => setCopied(false), 1600)
  }

  const handleSpeak = () => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return
    if (speaking) {
      window.speechSynthesis.cancel()
      setSpeaking(false)
      return
    }
    const cleanText = (message.content || '').replace(/[#*_`>\[\]]/g, ' ').replace(/https?:\/\/\S+/g, '')
    const utter = new SpeechSynthesisUtterance(cleanText.slice(0, 4000))
    utter.onend = () => setSpeaking(false)
    utter.onerror = () => setSpeaking(false)
    window.speechSynthesis.cancel()
    setSpeaking(true)
    window.speechSynthesis.speak(utter)
  }

  if (isUser) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        className="flex justify-end"
      >
        <div className="max-w-[85%] sm:max-w-[74%] flex flex-col items-end">
          <div
            className="px-4 py-3 rounded-2xl rounded-br-md text-[14px] leading-relaxed whitespace-pre-wrap shadow-md"
            style={{
              background: 'var(--user-bubble)',
              color: 'var(--user-bubble-text)',
            }}
          >
            {message.content}
          </div>
          {message.mode && (
            <span
              className="mt-1 mr-1 text-[10.5px] font-medium uppercase tracking-wider"
              style={{ color: 'var(--text-muted)' }}
            >
              {message.mode} mode
            </span>
          )}
        </div>
      </motion.div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="flex items-start gap-3 sm:gap-3.5"
    >
      {/* Assistant Orb Avatar */}
      <div className="pt-0.5 shrink-0">
        <ResearchOrb size="sm" active={isStreaming} />
      </div>

      <div className="min-w-0 flex-1">
        {/* Agent header */}
        <div className="flex items-center gap-2 mb-1.5">
          <span className="text-[13px] font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            ResearchX
          </span>
          {message.meta?.mode && (
            <span
              className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded-md"
              style={{
                background: 'var(--bg-surface-elevated)',
                color: 'var(--text-muted)',
              }}
            >
              {message.meta.mode}
            </span>
          )}
          {message.meta?.latencyMs != null && !isStreaming && (
            <span className="text-[11px] font-mono" style={{ color: 'var(--text-muted)' }}>
              {formatLatency(message.meta.latencyMs)}
            </span>
          )}
        </div>

        {/* Real-time / Collapsible LangGraph Trace */}
        <TraceStepper
          trace={message.trace}
          isStreaming={isStreaming}
          liveStatus={message.liveStatus}
          meta={message.meta}
        />

        {/* Inline error state */}
        {isError ? (
          <div
            className="p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            style={{
              background: 'rgba(244, 63, 94, 0.08)',
              borderColor: 'rgba(244, 63, 94, 0.28)',
            }}
          >
            <div className="flex items-start gap-2.5 min-w-0">
              <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0 text-rose-400" />
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-rose-300">Research request failed</p>
                <p className="text-[12.5px] mt-0.5 break-words" style={{ color: 'var(--text-secondary)' }}>
                  {message.error || 'Unable to reach ResearchX backend.'}
                </p>
              </div>
            </div>
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[12px] font-semibold text-white bg-rose-500 hover:bg-rose-400 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Retry
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Sources horizontal strip */}
            {sources.length > 0 && (
              <div className="mb-3">
                <div className="flex items-center justify-between mb-1.5">
                  <span
                    className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    <Library className="w-3.5 h-3.5" style={{ color: 'var(--accent-cyan)' }} />
                    {sources.length} {sources.length === 1 ? 'Source' : 'Sources'}
                  </span>
                  {sources.length > 3 && (
                    <button
                      type="button"
                      onClick={() => onOpenSources?.(sources)}
                      className="text-[11px] font-medium hover:underline cursor-pointer"
                      style={{ color: 'var(--accent-cyan)' }}
                    >
                      View all →
                    </button>
                  )}
                </div>
                <div className="flex gap-2 overflow-x-auto pb-1.5 custom-scroll">
                  {sources.slice(0, 6).map((source) => (
                    <SourcePill key={source.url} source={source} />
                  ))}
                </div>
              </div>
            )}

            {/* Answer body */}
            {isStreaming && !message.content ? (
              <div className="space-y-2.5 py-2 max-w-2xl">
                <div className="h-3.5 rounded-full w-4/5 animate-pulse" style={{ background: 'var(--bg-surface-elevated)' }} />
                <div className="h-3.5 rounded-full w-full animate-pulse" style={{ background: 'var(--bg-surface-elevated)' }} />
                <div className="h-3.5 rounded-full w-3/5 animate-pulse" style={{ background: 'var(--bg-surface-elevated)' }} />
              </div>
            ) : (
              <div className="prose-research">
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  components={{
                    code: CodeBlock,
                    table: ({ children }) => (
                      <div className="table-wrap custom-scroll">
                        <table>{children}</table>
                      </div>
                    ),
                    a: ({ href, children }) => (
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-baseline gap-0.5 font-medium underline decoration-indigo-400/50 underline-offset-2 hover:decoration-cyan-400 transition-colors"
                        style={{ color: 'var(--accent-cyan)' }}
                      >
                        <span>{children}</span>
                        <ExternalLink className="w-2.5 h-2.5 inline shrink-0 opacity-70" />
                      </a>
                    ),
                  }}
                >
                  {message.content || ''}
                </ReactMarkdown>
              </div>
            )}

            {/* Actions bar */}
            {!isStreaming && message.content && (
              <div className="mt-3 flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11.5px] font-medium transition-colors hover:bg-white/10 cursor-pointer"
                  style={{ color: copied ? 'var(--accent-emerald)' : 'var(--text-muted)' }}
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>

                <button
                  type="button"
                  onClick={handleSpeak}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11.5px] font-medium transition-colors hover:bg-white/10 cursor-pointer"
                  style={{ color: speaking ? 'var(--accent-cyan)' : 'var(--text-muted)' }}
                >
                  {speaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                  {speaking ? 'Stop' : 'Listen'}
                </button>

                {sources.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onOpenSources?.(sources)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11.5px] font-medium transition-colors hover:bg-white/10 cursor-pointer"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    <Library className="w-3.5 h-3.5" />
                    Sources ({sources.length})
                  </button>
                )}

                {isLastAssistant && onRetry && (
                  <button
                    type="button"
                    onClick={onRetry}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11.5px] font-medium transition-colors hover:bg-white/10 cursor-pointer"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Regenerate
                  </button>
                )}

                <div className="ml-auto flex items-center gap-0.5">
                  <button
                    type="button"
                    aria-label="Helpful response"
                    onClick={() => setFeedback((f) => (f === 'up' ? null : 'up'))}
                    className="p-1.5 rounded-lg transition-colors hover:bg-white/10 cursor-pointer"
                    style={{ color: feedback === 'up' ? 'var(--accent-emerald)' : 'var(--text-muted)' }}
                  >
                    <ThumbsUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Unhelpful response"
                    onClick={() => setFeedback((f) => (f === 'down' ? null : 'down'))}
                    className="p-1.5 rounded-lg transition-colors hover:bg-white/10 cursor-pointer"
                    style={{ color: feedback === 'down' ? 'var(--accent-rose)' : 'var(--text-muted)' }}
                  >
                    <ThumbsDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </motion.div>
  )
}
