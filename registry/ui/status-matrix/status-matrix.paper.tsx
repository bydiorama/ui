// StatusMatrix as a Paper component: a view of status-matrix.tsx (ADR 0034), not
// distributed. It draws the frame a held matrix shows; the signal itself is motion.

// Each status's key frame, row by row: 0 off, 1 ember, 2 glow, 3 lit.
const FRAME = {
  waiting: '0000000000333330000000000',
  typing: '0000020302301030000000000',
  thinking: '0111010001103011000101110',
  working: '0333132003300033002313330',
  streaming: '1233023123300120000100000',
  done: '0000300030303000300000000',
  failed: '3000303030003000303030003',
  stopped: '0000003330033300333000000',
};
const OPACITY = [0.1, 0.15, 0.35, 1];

const COLOR = {
  light: {
    accent: 'var(--ui-bg-accent-legible)',
    success: 'var(--ui-intent-success-fg)',
    danger: 'var(--ui-intent-danger-fg)',
    muted: 'var(--ui-text-muted)',
  },
  dark: {
    accent: 'var(--ui-dark-bg-accent-legible)',
    success: 'var(--ui-dark-intent-success-fg)',
    danger: 'var(--ui-dark-intent-danger-fg)',
    muted: 'var(--ui-dark-text-muted)',
  },
};
const INK = {
  waiting: 'accent',
  typing: 'muted',
  thinking: 'accent',
  working: 'accent',
  streaming: 'accent',
  progress: 'accent',
  done: 'success',
  failed: 'danger',
  stopped: 'muted',
} as const;

// Columns fill from the bottom up, left to right; the next dot is an ember.
function getProgressFrame(value: number, max: number): string {
  const exact = max > 0 ? Math.min(1, Math.max(0, value / max)) * 25 : 0;
  const half = Math.abs((exact % 1) - 0.5) < 1e-9;
  const lit = half ? 2 * Math.round(exact / 2) : Math.round(exact);
  return Array.from({ length: 25 }, (_, i) => {
    const place = (i % 5) * 5 + 4 - Math.floor(i / 5);
    return place < lit ? '3' : place === lit ? '1' : '0';
  }).join('');
}

export default function StatusMatrix({
  status = 'working',
  value = 48,
  max = 100,
  size = 'md',
  scheme = 'light',
}: {
  status?: 'waiting' | 'typing' | 'thinking' | 'working' | 'streaming' | 'progress' | 'done' | 'failed' | 'stopped';
  /** Progress only. */
  value?: number;
  /** Progress only. */
  max?: number;
  /** Medium is 16px, beside a line of text. Small is 14px, in a list. */
  size?: 'md' | 'sm';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
}) {
  const frame = status === 'progress' ? getProgressFrame(value, max) : FRAME[status];
  const side = size === 'sm' ? 14 : 16;

  return (
    <svg layer-name="Status matrix" width={side} height={side} viewBox="0 0 16 16" fill={COLOR[scheme][INK[status]]} style={{ flexShrink: 0 }}>
      {frame.split('').map((level, i) => (
        <circle key={i} cx={2 + 3 * (i % 5)} cy={2 + 3 * Math.floor(i / 5)} r={1} opacity={OPACITY[Number(level)]} />
      ))}
    </svg>
  );
}
