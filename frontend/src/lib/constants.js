export const RESEARCH_MODES = [
  {
    id: 'quick',
    label: 'Quick',
    shortLabel: 'Quick',
    description: 'Fast, focused summary with targeted verification',
    icon: 'Zap',
  },
  {
    id: 'balanced',
    label: 'Balanced',
    shortLabel: 'Balanced',
    description: 'Multi-source synthesis with clean citations',
    icon: 'Compass',
  },
  {
    id: 'deep',
    label: 'Deep Research',
    shortLabel: 'Deep',
    description: 'Cross-referenced brief with full page reads',
    icon: 'Sparkles',
  },
]

export const STARTER_PROMPTS = [
  {
    id: 'agentic-ai',
    category: 'Deep Dive',
    title: 'Multi-agent AI architectures in 2026',
    prompt: 'Compare the leading multi-agent AI orchestration frameworks (LangGraph, CrewAI, AutoGen, and OpenAI Agents SDK) with strengths, trade-offs, and best use cases.',
    mode: 'deep',
    accent: 'indigo',
  },
  {
    id: 'solid-state',
    category: 'Breakthroughs',
    title: 'Solid-state battery commercialization',
    prompt: 'What is the latest progress on solid-state EV battery commercialization? Summarize key automakers, timelines, and remaining engineering hurdles with sources.',
    mode: 'balanced',
    accent: 'cyan',
  },
  {
    id: 'react-perf',
    category: 'Engineering',
    title: 'React Compiler & modern performance',
    prompt: 'Explain how the React Compiler optimizes rendering under the hood and what developers should still manually optimize in production apps.',
    mode: 'balanced',
    accent: 'emerald',
  },
  {
    id: 'web-trends',
    category: 'Quick Fact',
    title: 'Top open-weight reasoning models',
    prompt: 'Which open-weight reasoning LLMs currently lead coding and math benchmarks, and what hardware is needed to run them locally?',
    mode: 'quick',
    accent: 'amber',
  },
]

export function formatLatency(ms) {
  if (typeof ms !== 'number' || Number.isNaN(ms)) return null
  if (ms < 1000) return `${Math.round(ms)}ms`
  return `${(ms / 1000).toFixed(1)}s`
}

export function formatRelativeTime(isoOrMs) {
  const ts = typeof isoOrMs === 'number' ? isoOrMs : new Date(isoOrMs).getTime()
  if (Number.isNaN(ts)) return ''
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000))
  if (diffSec < 45) return 'Just now'
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`
  if (diffSec < 604800) return `${Math.floor(diffSec / 86400)}d ago`
  return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

export function getDomain(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return ''
  }
}

export function createThread(title = 'New research') {
  const now = Date.now()
  return {
    id: `rx-${now}-${Math.random().toString(36).slice(2, 7)}`,
    title,
    pinned: false,
    createdAt: now,
    updatedAt: now,
    messages: [],
  }
}

export function deriveTitle(query) {
  const cleaned = query.trim().replace(/\s+/g, ' ')
  if (!cleaned) return 'New research'
  return cleaned.length > 48 ? `${cleaned.slice(0, 48).trim()}…` : cleaned
}
