import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Brain,
  ExternalLink,
  FileText,
  GitBranch,
  Globe2,
  Library,
  Play,
  Search,
  Sparkles,
  SquareCheck,
  X,
} from 'lucide-react'
import { getDomain } from '../lib/constants'

const GRAPH_NODES = [
  {
    id: 'start',
    label: '__start__',
    subtitle: 'User query + mode system prompt',
    file: 'backend/index.js',
    icon: Play,
    color: '#64748b',
  },
  {
    id: 'llm',
    label: 'llm',
    subtitle: 'Gemini model bound with research tools',
    file: 'backend/config/llm.js',
    icon: Brain,
    color: '#6366f1',
  },
  {
    id: 'toolNode',
    label: 'toolNode',
    subtitle: 'Executes webSearch & fetch_url via Ateve',
    file: 'backend/tools/*.js',
    icon: Globe2,
    color: '#22d3ee',
  },
  {
    id: 'end',
    label: '__end__',
    subtitle: 'Final cited Markdown brief + sources',
    file: 'backend/graph.js',
    icon: SquareCheck,
    color: '#10b981',
  },
]

function AgentGraphView({ activeNode, isGenerating, health }) {
  const [selectedId, setSelectedId] = useState('llm')
  const selected = GRAPH_NODES.find((n) => n.id === selectedId) || GRAPH_NODES[1]

  const isNodeLive = (id) => isGenerating && activeNode === id

  return (
    <div className="space-y-4">
      <div
        className="p-3.5 rounded-2xl border"
        style={{
          background: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div className="flex items-center justify-between mb-3">
          <span className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
            Live StateGraph Topology
          </span>
          <span
            className="inline-flex items-center gap-1.5 text-[10.5px] font-mono px-2 py-0.5 rounded-full"
            style={{
              background: isGenerating ? 'var(--accent-cyan-soft)' : 'var(--bg-surface-elevated)',
              color: isGenerating ? 'var(--accent-cyan)' : 'var(--text-muted)',
            }}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${isGenerating ? 'animate-pulse' : ''}`}
              style={{ background: isGenerating ? 'var(--accent-cyan)' : 'var(--text-muted)' }}
            />
            {isGenerating ? `active: ${activeNode || 'llm'}` : 'idle'}
          </span>
        </div>

        {/* Interactive Graph SVG */}
        <svg viewBox="0 0 320 330" className="w-full h-auto select-none">
          <defs>
            <marker id="rx-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748b" />
            </marker>
            <marker id="rx-arrow-active" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#22d3ee" />
            </marker>
          </defs>

          {/* Edge: start -> llm */}
          <line
            x1="160"
            y1="54"
            x2="160"
            y2="92"
            stroke={isNodeLive('start') || isNodeLive('llm') ? '#22d3ee' : 'rgba(148,163,184,0.35)'}
            strokeWidth="2"
            className={isNodeLive('start') ? 'graph-edge-active' : ''}
            markerEnd={isNodeLive('start') ? 'url(#rx-arrow-active)' : 'url(#rx-arrow)'}
          />

          {/* Edge: llm -> toolNode (left curve) */}
          <path
            d="M 118 144 C 52 156, 52 198, 108 214"
            fill="none"
            stroke={isNodeLive('toolNode') ? '#22d3ee' : 'rgba(148,163,184,0.35)'}
            strokeWidth="2"
            className={isNodeLive('toolNode') ? 'graph-edge-active' : ''}
            markerEnd={isNodeLive('toolNode') ? 'url(#rx-arrow-active)' : 'url(#rx-arrow)'}
          />
          <text x="16" y="182" fontSize="9.5" fill="var(--text-muted)" fontFamily="JetBrains Mono, monospace">
            tool_calls
          </text>

          {/* Edge: toolNode -> llm (right curve) */}
          <path
            d="M 212 214 C 268 198, 268 156, 202 144"
            fill="none"
            stroke={isNodeLive('llm') ? '#818cf8' : 'rgba(148,163,184,0.35)'}
            strokeWidth="2"
            className={isNodeLive('llm') ? 'graph-edge-active' : ''}
            markerEnd={isNodeLive('llm') ? 'url(#rx-arrow-active)' : 'url(#rx-arrow)'}
          />
          <text x="242" y="182" fontSize="9.5" fill="var(--text-muted)" fontFamily="JetBrains Mono, monospace">
            results
          </text>

          {/* Edge: llm -> end */}
          <path
            d="M 160 150 L 160 190 M 160 246 L 160 278"
            fill="none"
            stroke={isNodeLive('end') ? '#10b981' : 'rgba(148,163,184,0.28)'}
            strokeWidth="2"
            strokeDasharray={isNodeLive('end') ? '6 6' : '4 4'}
            className={isNodeLive('end') ? 'graph-edge-active' : ''}
            markerEnd={isNodeLive('end') ? 'url(#rx-arrow-active)' : 'url(#rx-arrow)'}
          />

          {/* Nodes */}
          {[
            { id: 'start', x: 86, y: 14, w: 148, h: 40, label: '__start__', sub: 'Request', color: '#64748b' },
            { id: 'llm', x: 74, y: 96, w: 172, h: 52, label: 'llm (Gemini)', sub: 'shouldContinue()', color: '#6366f1' },
            { id: 'toolNode', x: 74, y: 192, w: 172, h: 52, label: 'toolNode', sub: 'webSearch · fetch_url', color: '#22d3ee' },
            { id: 'end', x: 86, y: 280, w: 148, h: 40, label: '__end__', sub: 'Cited Brief', color: '#10b981' },
          ].map((node) => {
            const live = isNodeLive(node.id)
            const selectedMatch = selectedId === node.id
            return (
              <g
                key={node.id}
                onClick={() => setSelectedId(node.id)}
                style={{ cursor: 'pointer' }}
              >
                {live && (
                  <rect
                    x={node.x - 4}
                    y={node.y - 4}
                    width={node.w + 8}
                    height={node.h + 8}
                    rx="15"
                    fill="none"
                    stroke={node.color}
                    strokeOpacity="0.55"
                    strokeWidth="2"
                  >
                    <animate attributeName="stroke-opacity" values="0.2;0.85;0.2" dur="1.4s" repeatCount="indefinite" />
                  </rect>
                )}
                <rect
                  x={node.x}
                  y={node.y}
                  width={node.w}
                  height={node.h}
                  rx="12"
                  fill="var(--bg-surface-elevated)"
                  stroke={selectedMatch || live ? node.color : 'var(--border-strong)'}
                  strokeWidth={selectedMatch || live ? '1.8' : '1.1'}
                />
                <text
                  x={node.x + node.w / 2}
                  y={node.y + (node.h > 45 ? 23 : 18)}
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight="700"
                  fill="var(--text-primary)"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {node.label}
                </text>
                <text
                  x={node.x + node.w / 2}
                  y={node.y + (node.h > 45 ? 39 : 31)}
                  textAnchor="middle"
                  fontSize="10"
                  fill="var(--text-muted)"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                >
                  {node.sub}
                </text>
              </g>
            )
          })}
        </svg>
      </div>

      {/* Selected node details */}
      <div
        className="p-3.5 rounded-2xl border space-y-2"
        style={{
          background: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div className="flex items-center gap-2">
          <div
            className="w-8 h-8 rounded-xl flex items-center justify-center"
            style={{ background: `${selected.color}22`, color: selected.color }}
          >
            <selected.icon className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-[13px] font-bold font-mono" style={{ color: 'var(--text-primary)' }}>
              {selected.label}
            </p>
            <p className="text-[11px] font-mono" style={{ color: 'var(--text-muted)' }}>
              {selected.file}
            </p>
          </div>
        </div>
        <p className="text-[12.5px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          {selected.subtitle}
        </p>
      </div>

      {/* Runtime summary */}
      <div
        className="p-3.5 rounded-2xl border space-y-2 text-[12px]"
        style={{
          background: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <p className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
          Connected Backend Stack
        </p>
        <div className="flex justify-between">
          <span style={{ color: 'var(--text-muted)' }}>LLM Model</span>
          <span className="font-mono font-medium" style={{ color: 'var(--text-primary)' }}>
            {health?.model || 'gemini-3.5-flash-lite'}
          </span>
        </div>
        <div className="flex justify-between">
          <span style={{ color: 'var(--text-muted)' }}>Web Engine</span>
          <span className="font-mono font-medium" style={{ color: 'var(--accent-cyan)' }}>
            Ateve SDK
          </span>
        </div>
        <div className="flex justify-between">
          <span style={{ color: 'var(--text-muted)' }}>Streaming</span>
          <span className="font-mono font-medium" style={{ color: 'var(--accent-emerald)' }}>
            SSE /chat/stream
          </span>
        </div>
        <div className="flex justify-between">
          <span style={{ color: 'var(--text-muted)' }}>Fallback API</span>
          <span className="font-mono font-medium" style={{ color: 'var(--text-secondary)' }}>
            POST /chat
          </span>
        </div>
      </div>
    </div>
  )
}

function SourcesView({ sources = [] }) {
  const [filter, setFilter] = useState('')

  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase()
    if (!q) return sources
    return sources.filter(
      (s) =>
        s.title?.toLowerCase().includes(q) ||
        s.domain?.toLowerCase().includes(q) ||
        s.snippet?.toLowerCase().includes(q)
    )
  }, [sources, filter])

  return (
    <div className="space-y-3">
      <div
        className="flex items-center gap-2 px-3 py-2 rounded-xl border"
        style={{
          background: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <Search className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--text-muted)' }} />
        <input
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Filter sources..."
          className="w-full bg-transparent text-[12.5px] outline-none placeholder:opacity-60"
          style={{ color: 'var(--text-primary)' }}
        />
        {filter && (
          <button type="button" onClick={() => setFilter('')} style={{ color: 'var(--text-muted)' }}>
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div
          className="p-6 rounded-2xl border border-dashed text-center"
          style={{ borderColor: 'var(--border-strong)' }}
        >
          <Sparkles className="w-5 h-5 mx-auto mb-2" style={{ color: 'var(--text-muted)' }} />
          <p className="text-[13px] font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
            {sources.length === 0 ? 'No sources collected yet' : 'No matching sources'}
          </p>
          <p className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
            Ask a research question and verified links will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((source, idx) => (
            <a
              key={source.url}
              href={source.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group block p-3 rounded-xl border transition-all hover:border-indigo-500/45"
              style={{
                background: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <div className="flex items-center gap-2 mb-1.5">
                <span
                  className="text-[10px] font-mono px-1.5 py-0.5 rounded"
                  style={{
                    background: 'var(--bg-surface-elevated)',
                    color: 'var(--text-muted)',
                  }}
                >
                  {idx + 1}
                </span>
                {source.favicon ? (
                  <img src={source.favicon} alt="" className="w-3.5 h-3.5 rounded-xs shrink-0" />
                ) : (
                  <Globe2 className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent-cyan)' }} />
                )}
                <span className="text-[11px] font-medium truncate" style={{ color: 'var(--text-muted)' }}>
                  {source.domain || getDomain(source.url)}
                </span>
                {source.fetched && (
                  <span
                    className="ml-auto inline-flex items-center gap-1 text-[9.5px] font-semibold px-1.5 py-0.5 rounded-full"
                    style={{
                      background: 'var(--accent-cyan-soft)',
                      color: 'var(--accent-cyan)',
                    }}
                  >
                    <FileText className="w-2.5 h-2.5" />
                    Read
                  </span>
                )}
                <ExternalLink
                  className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                  style={{ color: 'var(--accent-cyan)' }}
                />
              </div>
              <p
                className="text-[12.5px] font-semibold leading-snug group-hover:text-indigo-400 transition-colors mb-1"
                style={{ color: 'var(--text-primary)' }}
              >
                {source.title}
              </p>
              {source.snippet && (
                <p className="text-[11.5px] leading-relaxed line-clamp-3" style={{ color: 'var(--text-muted)' }}>
                  {source.snippet}
                </p>
              )}
            </a>
          ))}
        </div>
      )}
    </div>
  )
}

export default function InspectorDrawer({
  isOpen,
  activeTab,
  onTabChange,
  onClose,
  sources,
  activeNode,
  isGenerating,
  health,
}) {
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-30 bg-black/50 backdrop-blur-xs xl:hidden"
          />
          <motion.aside
            initial={{ x: 360, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 360, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
            className="fixed xl:relative right-0 inset-y-0 z-40 w-[330px] max-w-[92vw] h-full border-l flex flex-col shrink-0 shadow-2xl xl:shadow-none"
            style={{
              background: 'var(--bg-sidebar)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            {/* Header + Tabs */}
            <div
              className="p-3 border-b flex items-center justify-between gap-2 shrink-0"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <div
                className="flex items-center p-1 rounded-xl border flex-1"
                style={{
                  background: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                {[
                  { id: 'sources', label: `Sources${sources.length ? ` (${sources.length})` : ''}`, icon: Library },
                  { id: 'graph', label: 'Agent Graph', icon: GitBranch },
                ].map((tab) => {
                  const active = activeTab === tab.id
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => onTabChange(tab.id)}
                      className="relative flex-1 inline-flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg text-[12px] font-semibold cursor-pointer transition-colors"
                      style={{ color: active ? '#fff' : 'var(--text-muted)' }}
                    >
                      {active && (
                        <motion.span
                          layoutId="inspector-tab-bg"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-lg"
                          style={{ background: 'var(--accent-indigo)' }}
                        />
                      )}
                      <tab.icon className="relative w-3.5 h-3.5" />
                      <span className="relative whitespace-nowrap">{tab.label}</span>
                    </button>
                  )
                })}
              </div>

              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
                style={{ color: 'var(--text-muted)' }}
                aria-label="Close inspector"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto custom-scroll p-3.5">
              {activeTab === 'sources' ? (
                <SourcesView sources={sources} />
              ) : (
                <AgentGraphView activeNode={activeNode} isGenerating={isGenerating} health={health} />
              )}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}
