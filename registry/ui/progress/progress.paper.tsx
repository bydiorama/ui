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
  hasValueText = false,
  isLabelHidden = false,
  scheme = 'light',
}: {
  label?: string;
  /** @min 0 */
  value?: number;
  max?: number;
  size?: 'md' | 'sm' | 'xs';
  hasValueText?: boolean;
  isLabelHidden?: boolean;
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
}) {
  const c = COLOR[scheme];
  const safeMax = max > 0 ? max : 100;
  const percent = (Math.min(Math.max(value, 0), safeMax) / safeMax) * 100;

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
              {Math.round(percent) + '%'}
            </span>
          )}
        </div>
      )}
      <div
        layer-name="Track"
        style={{ width: '100%', height: HEIGHT[size], overflow: 'hidden', borderRadius: 'var(--ui-radius-full)', backgroundColor: c.track }}
      >
        <div layer-name="Fill" style={{ width: percent + '%', height: '100%', borderRadius: 'var(--ui-radius-full)', backgroundColor: c.fill }} />
      </div>
    </div>
  );
}
