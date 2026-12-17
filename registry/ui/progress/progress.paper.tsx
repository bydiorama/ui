// Progress as a Paper component: a view of progress.tsx (ADR 0034), not distributed.
// Not drawn: the gradient variant. Paper holds no gradient token, so a typed
// one would keep Diorama's colours in a file with another brand.
const COLOR = {
  light: { track: 'var(--ui-bg-sunken)', fill: 'var(--ui-bg-accent-legible)', label: 'var(--ui-text-muted)', value: 'var(--ui-text-secondary)' },
  dark: {
    track: 'var(--ui-dark-bg-sunken)',
    fill: 'var(--ui-dark-bg-accent-legible)',
    label: 'var(--ui-dark-text-muted)',
    value: 'var(--ui-dark-text-secondary)',
  },
};

const HEIGHT = { md: 16, sm: 8, xs: 6 };

const TEXT = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-body-sm)',
  fontWeight: 'var(--ui-text-body-sm-weight)' as never,
  lineHeight: 'var(--ui-text-body-sm-leading)',
  letterSpacing: 'var(--ui-text-body-sm-tracking)',
};

export default function Progress({
  label = 'Usage',
  value = 62,
  max = 100,
  size = 'md',
  variant = 'solid',
  hasValueText = false,
  isLabelHidden = false,
  scheme = 'light',
}: {
  label?: string;
  /** @min 0 */
  value?: number;
  /** The number of steps when segmented. In code it is required there. */
  max?: number;
  size?: 'md' | 'sm' | 'xs';
  /** Segmented draws one segment per step of Max. Code also has gradient. */
  variant?: 'solid' | 'segmented';
  hasValueText?: boolean;
  isLabelHidden?: boolean;
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
}) {
  const c = COLOR[scheme];
  const isSegmented = variant === 'segmented';
  const rawMax = max > 0 ? max : 100;
  const safeMax = isSegmented ? Math.max(1, Math.round(rawMax)) : rawMax;
  const inRange = Math.min(Math.max(value, 0), safeMax);
  const clamped = isSegmented ? Math.floor(inRange) : inRange;
  const percent = (clamped / safeMax) * 100;

  return (
    <div layer-name="Progress" style={{ display: 'flex', flexDirection: 'column', width: '100%', gap: 'var(--ui-space-sm)' }}>
      {(!isLabelHidden || hasValueText) && (
        <div layer-name="Text" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--ui-space-sm)' }}>
          {!isLabelHidden && (
            <span layer-name="Label" style={{ ...TEXT, flex: '1 1 0%', color: c.label }}>
              {label}
            </span>
          )}
          {hasValueText && (
            <span layer-name="Value" style={{ ...TEXT, color: c.value }}>
              {isSegmented ? clamped + '/' + safeMax : Math.round(percent) + '%'}
            </span>
          )}
        </div>
      )}
      {isSegmented ? (
        <div layer-name="Segments" style={{ display: 'flex', width: '100%', height: HEIGHT[size], gap: 2 }}>
          {Array.from({ length: safeMax }, (_, step) => (
            <div
              key={step}
              layer-name="Segment"
              style={{ flex: '1 1 0%', minWidth: 0, height: '100%', borderRadius: 'var(--ui-radius-sm)', backgroundColor: step < clamped ? c.fill : c.track }}
            />
          ))}
        </div>
      ) : (
        <div
          layer-name="Track"
          style={{ width: '100%', height: HEIGHT[size], overflow: 'hidden', borderRadius: 'var(--ui-radius-full)', backgroundColor: c.track }}
        >
          <div layer-name="Fill" style={{ width: percent + '%', height: '100%', borderRadius: 'var(--ui-radius-full)', backgroundColor: c.fill }} />
        </div>
      )}
    </div>
  );
}
