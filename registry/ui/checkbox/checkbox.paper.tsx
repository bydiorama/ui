// Checkbox as a Paper component: a view of checkbox.tsx (ADR 0034), not distributed.
const COLOR = {
  light: {
    accent: 'var(--ui-bg-accent)',
    accentHover: 'var(--ui-bg-accent-hover)',
    onAccent: 'var(--ui-text-on-accent)',
    surface: 'var(--ui-bg-surface)',
    sunken: 'var(--ui-bg-sunken)',
    primary: 'var(--ui-text-primary)',
    muted: 'var(--ui-text-muted)',
    disabled: 'var(--ui-text-disabled)',
    edgeSubtle: 'var(--ui-border-subtle)',
    edgeControl: 'var(--ui-border-control)',
    edgeStrong: 'var(--ui-border-strong)',
    focus: 'var(--ui-border-focus)',
    ringGap: 'var(--ui-bg-base)',
    ring: 'var(--ui-focus-ring-color)',
  },
  dark: {
    accent: 'var(--ui-dark-bg-accent)',
    accentHover: 'var(--ui-dark-bg-accent-hover)',
    onAccent: 'var(--ui-dark-text-on-accent)',
    surface: 'var(--ui-dark-bg-surface)',
    sunken: 'var(--ui-dark-bg-sunken)',
    primary: 'var(--ui-dark-text-primary)',
    muted: 'var(--ui-dark-text-muted)',
    disabled: 'var(--ui-dark-text-disabled)',
    edgeSubtle: 'var(--ui-dark-border-subtle)',
    edgeControl: 'var(--ui-dark-border-control)',
    edgeStrong: 'var(--ui-dark-border-strong)',
    focus: 'var(--ui-dark-border-focus)',
    ringGap: 'var(--ui-dark-bg-base)',
    ring: 'var(--ui-dark-focus-ring-color)',
  },
};

// Griddy Check and Minus.
const CHECK =
  'M8.75 18.29c-.32 0-.64-.12-.885-.365l-4.645-4.65 1.06-1.06 4.47 4.47 10.97-10.97 1.06 1.06L9.635 17.92a1.245 1.245 0 0 1-.885.365v.005Z';
const MINUS = 'M20 11.25H4v1.5h16v-1.5Z';

export default function Checkbox({
  children = 'Send me product updates',
  isChecked = false,
  isIndeterminate = false,
  description = '',
  labelPlacement = 'end',
  isLabelHidden = false,
  isDisabled = false,
  state = 'rest',
  scheme = 'light',
}: {
  /** @label Label */
  children?: string;
  isChecked?: boolean;
  /** Part of what it covers is selected. Wins over Is checked. */
  isIndeterminate?: boolean;
  /** Empty hides it. In code, leave it out. */
  description?: string;
  /** Start is the settings row: full width, with the box at the end. */
  labelPlacement?: 'end' | 'start';
  isLabelHidden?: boolean;
  isDisabled?: boolean;
  /** Paper only. In code this comes from the pointer and keyboard. */
  state?: 'rest' | 'hover' | 'focus';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
}) {
  const c = COLOR[scheme];
  const isHover = state === 'hover';
  const isFocus = state === 'focus' && !isDisabled;
  const isRow = labelPlacement === 'start';
  const hasDescription = description !== '';

  let fill = c.surface;
  let edge = isHover ? c.edgeStrong : c.edgeControl;
  let ink = c.onAccent;
  if (isIndeterminate) {
    fill = c.sunken;
    edge = isHover ? c.primary : c.edgeStrong;
    ink = c.primary;
  } else if (isChecked) {
    fill = isHover ? c.accentHover : c.accent;
    edge = fill;
  }
  if (isDisabled) {
    fill = c.sunken;
    edge = c.edgeSubtle;
    ink = c.disabled;
  }
  if (isFocus) edge = c.focus;

  return (
    <label
      layer-name="Checkbox"
      style={{
        display: 'flex',
        flexDirection: isRow ? 'row-reverse' : 'row',
        justifyContent: isRow ? 'space-between' : 'flex-start',
        alignItems: hasDescription ? 'flex-start' : 'center',
        boxSizing: 'border-box',
        width: isRow ? '100%' : 'fit-content',
        gap: 'var(--ui-space-sm)',
        minHeight: 'var(--ui-choice-row-min-height)',
      }}
    >
      <span
        layer-name="Box"
        style={{
          display: 'flex',
          flexShrink: 0,
          alignItems: 'center',
          justifyContent: 'center',
          boxSizing: 'border-box',
          width: 18,
          height: 18,
          marginTop: 1,
          borderRadius: 'var(--ui-radius-sm)',
          border: '1px solid ' + edge,
          backgroundColor: fill,
          ...(isFocus ? { boxShadow: '0 0 0 2px ' + c.ringGap + ', 0 0 0 4px ' + c.ring } : {}),
        }}
      >
        {(isChecked || isIndeterminate) && (
          <svg layer-name="Mark" width="14" height="14" viewBox="0 0 24 24" fill={ink}>
            <path d={isIndeterminate ? MINUS : CHECK} />
          </svg>
        )}
      </span>
      {!isLabelHidden && (
        <span
          layer-name="Text"
          style={{
            display: 'flex',
            flexDirection: 'column',
            flex: isRow || hasDescription ? '1 1 0%' : '0 1 auto',
            minWidth: 0,
            gap: 'var(--ui-space-xs)',
          }}
        >
          <span
            layer-name="Label"
            style={{
              fontFamily: 'var(--ui-font-body)',
              fontSize: 'var(--ui-text-label-md)',
              fontWeight: 'var(--ui-text-label-md-weight)' as never,
              lineHeight: 'var(--ui-text-label-md-leading)',
              letterSpacing: 'var(--ui-text-label-md-tracking)',
              color: isDisabled ? c.disabled : c.primary,
            }}
          >
            {children}
          </span>
          {hasDescription && (
            <span
              layer-name="Description"
              style={{
                fontFamily: 'var(--ui-font-body)',
                fontSize: 'var(--ui-text-body-sm)',
                fontWeight: 'var(--ui-text-body-sm-weight)' as never,
                lineHeight: 'var(--ui-text-body-sm-leading)',
                letterSpacing: 'var(--ui-text-body-sm-tracking)',
                color: isDisabled ? c.disabled : c.muted,
              }}
            >
              {description}
            </span>
          )}
        </span>
      )}
    </label>
  );
}
