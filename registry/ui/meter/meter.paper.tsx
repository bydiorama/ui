// Meter as a Paper component: a view of meter.tsx (ADR 0034), not distributed.
const COLOR = {
  light: {
    track: 'var(--ui-bg-sunken)',
    none: 'var(--ui-bg-accent-legible)',
    warning: 'var(--ui-intent-warning-fg)',
    danger: 'var(--ui-intent-danger-fg)',
    rule: 'var(--ui-border-strong)',
    label: 'var(--ui-text-muted)',
    value: 'var(--ui-text-primary)',
  },
  dark: {
    track: 'var(--ui-dark-bg-sunken)',
    none: 'var(--ui-dark-bg-accent-legible)',
    warning: 'var(--ui-dark-intent-warning-fg)',
    danger: 'var(--ui-dark-intent-danger-fg)',
    rule: 'var(--ui-dark-border-strong)',
    label: 'var(--ui-dark-text-muted)',
    value: 'var(--ui-dark-text-primary)',
  },
};

const SMALL = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-label-sm)',
  fontWeight: 'var(--ui-text-label-sm-weight)' as never,
  lineHeight: 'var(--ui-text-label-sm-leading)',
  letterSpacing: 'var(--ui-text-label-sm-tracking)',
};

function getRatio(value: number, min: number, max: number): number {
  return max <= min ? 0 : Math.min(1, Math.max(0, (value - min) / (max - min)));
}

const round = (n: number) => Math.round(n * 100) / 100;

// The 80px ring's fill, clockwise from the top. A full turn is two halves,
// because one arc that ends where it starts draws nothing.
function getArc(ratio: number): string {
  if (ratio === 1) return 'M40 6A34 34 0 1 1 40 74A34 34 0 1 1 40 6';
  const angle = ratio * 2 * Math.PI;
  return 'M40 6A34 34 0 ' + (ratio > 0.5 ? 1 : 0) + ' 1 ' + round(40 + 34 * Math.sin(angle)) + ' ' + round(40 - 34 * Math.cos(angle));
}

export default function Meter({
  label = 'Storage',
  value = 62,
  min = 0,
  max = 100,
  valueText = '',
  shape = 'linear',
  intent = 'none',
  statusText = '',
  target = 80,
  targetText = '',
  emptyText = '',
  isLabelHidden = false,
  isLoading = false,
  scheme = 'light',
}: {
  /** Not drawn on the radial shape. */
  label?: string;
  value?: number;
  min?: number;
  max?: number;
  /** Replaces the percentage. */
  valueText?: string;
  shape?: 'linear' | 'radial';
  /** Needs a status text. In code, leave it out for none. */
  intent?: 'none' | 'warning' | 'danger';
  /** Shown with an intent, as in near limit. */
  statusText?: string;
  /** Linear only, and drawn only with a target text. */
  target?: number;
  /** Empty hides the target. In code, leave both out. */
  targetText?: string;
  /** Replaces the reading when there is none yet. In code the value is then null. */
  emptyText?: string;
  isLabelHidden?: boolean;
  isLoading?: boolean;
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
}) {
  const c = COLOR[scheme];
  const isEmpty = emptyText !== '';
  const hasReading = !isEmpty && !isLoading;
  const ratio = hasReading ? getRatio(value, min, max) : 0;
  const reading = valueText || Math.round(ratio * 100) + '%';
  const empty = isEmpty && !isLoading && (
    <span layer-name="Empty text" style={{ ...SMALL, color: c.label }}>
      {emptyText}
    </span>
  );

  if (shape === 'radial') {
    return (
      <div layer-name="Meter" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 'fit-content', gap: 'var(--ui-space-sm)' }}>
        <div layer-name="Ring" style={{ position: 'relative', display: 'flex', flexShrink: 0, alignItems: 'center', justifyContent: 'center', width: 80, height: 80 }}>
          <svg layer-name="Arc" width="80" height="80" viewBox="0 0 80 80" fill="none" strokeWidth="8" style={{ position: 'absolute', top: 0, left: 0 }}>
            <circle cx="40" cy="40" r="34" stroke={c.track} />
            {ratio > 0 && <path d={getArc(ratio)} stroke={c[intent]} strokeLinecap="round" />}
          </svg>
          {hasReading && (
            <span
              layer-name="Value"
              style={{
                position: 'relative',
                fontFamily: 'var(--ui-font-body)',
                fontSize: 'var(--ui-text-label-md)',
                fontWeight: 'var(--ui-text-label-md-weight)' as never,
                lineHeight: 'var(--ui-text-label-md-leading)',
                letterSpacing: 'var(--ui-text-label-md-tracking)',
                fontVariantNumeric: 'tabular-nums',
                color: c.value,
              }}
            >
              {reading}
            </span>
          )}
        </div>
        {hasReading && intent !== 'none' && (
          <span layer-name="Status text" style={{ ...SMALL, color: c.label }}>
            {statusText}
          </span>
        )}
        {empty}
      </div>
    );
  }

  const hasTarget = targetText !== '';
  const goal = getRatio(target, min, max);
  return (
    <div layer-name="Meter" style={{ display: 'flex', flexDirection: 'column', width: '100%', gap: 'var(--ui-space-sm)' }}>
      {(!isLabelHidden || hasReading || isEmpty) && (
        <div layer-name="Text" style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 'var(--ui-space-sm)' }}>
          {!isLabelHidden && (
            <span layer-name="Label" style={{ ...SMALL, color: c.label }}>
              {label}
            </span>
          )}
          {hasReading && (
            <span layer-name="Value" style={{ ...SMALL, fontVariantNumeric: 'tabular-nums', color: c.value }}>
              {intent === 'none' ? reading : reading + ', ' + statusText}
            </span>
          )}
          {empty}
        </div>
      )}
      <div
        layer-name="Bar"
        style={{ position: 'relative', display: 'flex', flexShrink: 0, alignItems: 'center', width: '100%', height: hasTarget ? 'var(--ui-space-lg)' : 'var(--ui-space-sm)' }}
      >
        <div layer-name="Track" style={{ width: '100%', height: 'var(--ui-space-sm)', borderRadius: 'var(--ui-radius-full)', backgroundColor: c.track }}>
          {ratio > 0 && (
            <div layer-name="Fill" style={{ width: ratio * 100 + '%', height: '100%', borderRadius: 'var(--ui-radius-full)', backgroundColor: c[intent] }} />
          )}
        </div>
        {hasTarget && <div layer-name="Target" style={{ position: 'absolute', top: 0, bottom: 0, left: goal * 100 + '%', borderLeft: '2px solid ' + c.rule }} />}
      </div>
      {hasTarget && (
        <div layer-name="Target row" style={{ position: 'relative', height: 'var(--ui-space-lg)' }}>
          <span
            layer-name="Target text"
            style={{
              ...SMALL,
              position: 'absolute',
              top: 0,
              ...(goal <= 0.5 ? { left: goal * 100 + '%' } : { right: (1 - goal) * 100 + '%' }),
              whiteSpace: 'nowrap',
              color: c.label,
            }}
          >
            {targetText}
          </span>
        </div>
      )}
    </div>
  );
}
