import { motion } from 'framer-motion'

export default function ResearchOrb({ size = 'lg', active = false }) {
  const dim = size === 'sm' ? 32 : size === 'md' ? 56 : 108

  return (
    <div
      className="relative inline-flex items-center justify-center select-none shrink-0"
      style={{ width: dim, height: dim }}
      aria-hidden="true"
    >
      {/* Outer ambient halo */}
      <motion.div
        className="absolute inset-0 rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(99,102,241,0.38) 0%, rgba(34,211,238,0.18) 42%, transparent 72%)',
          filter: size === 'sm' ? 'blur(6px)' : 'blur(14px)',
        }}
        animate={
          active
            ? { scale: [1, 1.24, 1], opacity: [0.65, 1, 0.65] }
            : { scale: [1, 1.1, 1], opacity: [0.55, 0.78, 0.55] }
        }
        transition={{ duration: active ? 1.8 : 4.2, repeat: Infinity, ease: 'easeInOut' }}
      />

      {/* Orbital Ring 1 */}
      <motion.svg
        viewBox="0 0 100 100"
        className="absolute inset-0 w-full h-full"
        animate={{ rotate: 360 }}
        transition={{ duration: active ? 4.5 : 18, repeat: Infinity, ease: 'linear' }}
      >
        <defs>
          <linearGradient id={`rx-orb-g1-${size}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#818cf8" stopOpacity="0.95" />
            <stop offset="50%" stopColor="#22d3ee" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#6366f1" stopOpacity="0.08" />
          </linearGradient>
        </defs>
        <ellipse
          cx="50"
          cy="50"
          rx="42"
          ry="18"
          fill="none"
          stroke={`url(#rx-orb-g1-${size})`}
          strokeWidth={size === 'sm' ? '3.5' : '1.8'}
          transform="rotate(-24 50 50)"
        />
        <circle cx="88" cy="34" r={size === 'sm' ? '5' : '3.2'} fill="#22d3ee" />
      </motion.svg>

      {/* Orbital Ring 2 */}
      {size !== 'sm' && (
        <motion.svg
          viewBox="0 0 100 100"
          className="absolute inset-0 w-full h-full"
          animate={{ rotate: -360 }}
          transition={{ duration: active ? 6 : 24, repeat: Infinity, ease: 'linear' }}
        >
          <defs>
            <linearGradient id={`rx-orb-g2-${size}`} x1="100%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.85" />
              <stop offset="60%" stopColor="#6366f1" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#a855f7" stopOpacity="0.05" />
            </linearGradient>
          </defs>
          <ellipse
            cx="50"
            cy="50"
            rx="40"
            ry="19"
            fill="none"
            stroke={`url(#rx-orb-g2-${size})`}
            strokeWidth="1.5"
            transform="rotate(36 50 50)"
          />
          <circle cx="19" cy="27" r="2.7" fill="#818cf8" />
        </motion.svg>
      )}

      {/* Core node */}
      <motion.div
        className="relative rounded-full flex items-center justify-center border border-white/25"
        style={{
          width: size === 'sm' ? 14 : size === 'md' ? 24 : 42,
          height: size === 'sm' ? 14 : size === 'md' ? 24 : 42,
          background:
            'radial-gradient(circle at 30% 30%, #e0f2fe 0%, #38bdf8 26%, #6366f1 68%, #312e81 100%)',
          boxShadow: active
            ? '0 0 22px rgba(34,211,238,0.65), inset 0 1px 4px rgba(255,255,255,0.65)'
            : '0 0 16px rgba(99,102,241,0.5), inset 0 1px 4px rgba(255,255,255,0.55)',
        }}
        animate={active ? { scale: [1, 1.12, 1] } : { scale: [1, 1.04, 1] }}
        transition={{ duration: active ? 1.2 : 3.2, repeat: Infinity, ease: 'easeInOut' }}
      />
    </div>
  )
}
