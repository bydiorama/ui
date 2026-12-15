// Switch as a Paper component: a view of switch.tsx (ADR 0034), not distributed.
// The thumb's shadow is --ui-shadow-sm, which Paper cannot hold as a token.
const COLOR = {
  light: {
    on: 'var(--ui-bg-accent-legible)',
    onHover: 'var(--ui-bg-accent-hover)',
    off: 'var(--ui-border-strong)',
    offHover: 'var(--ui-border-control)',
    sunken: 'var(--ui-bg-sunken)',
    edgeSubtle: 'var(--ui-border-subtle)',
    thumb: 'var(--ui-bg-surface)',
    shadow: 'color-mix(in srgb, var(--ui-text-primary) 16%, transparent)',
    primary: 'var(--ui-text-primary)',
    muted: 'var(--ui-text-muted)',
    disabled: 'var(--ui-text-disabled)',
    ringGap: 'var(--ui-bg-base)',
    ring: 'var(--ui-focus-ring-color)',
  },
  dark: {
    on: 'var(--ui-dark-bg-accent-legible)',
    onHover: 'var(--ui-dark-bg-accent-hover)',
    off: 'var(--ui-dark-border-strong)',
    offHover: 'var(--ui-dark-border-control)',
    sunken: 'var(--ui-dark-bg-sunken)',
    edgeSubtle: 'var(--ui-dark-border-subtle)',
    thumb: 'var(--ui-dark-bg-surface)',
    shadow: 'color-mix(in srgb, var(--ui-dark-bg-base) 25.6%, transparent)',
    primary: 'var(--ui-dark-text-primary)',
    muted: 'var(--ui-dark-text-muted)',
    disabled: 'var(--ui-dark-text-disabled)',
    ringGap: 'var(--ui-dark-bg-base)',
    ring: 'var(--ui-dark-focus-ring-color)',
  },
};

export default function Switch({
  children = 'Email notifications',
  isChecked = false,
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
  /** Empty hides it. In code, leave it out. */
  description?: string;
  /** Start is the settings row: full width, with the switch at the end. */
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
  const isRow = labelPlacement === 'start';
  const hasDescription = description !== '';

  let fill = isHover ? c.offHover : c.off;
  if (isChecked) fill = isHover ? c.onHover : c.on;
  if (isDisabled) fill = c.sunken;

  return (
    <label
      layer-name="Switch"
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
        layer-name="Track"
        style={{
          position: 'relative',
          display: 'flex',
          flexShrink: 0,
          boxSizing: 'border-box',
          width: 36,
          height: 20,
          borderRadius: 'var(--ui-radius-full)',
          border: '1px solid ' + (isDisabled ? c.edgeSubtle : fill),
          backgroundColor: fill,
          ...(state === 'focus' && !isDisabled ? { boxShadow: '0 0 0 2px ' + c.ringGap + ', 0 0 0 4px ' + c.ring } : {}),
        }}
      >
        <span
          layer-name="Thumb"
          style={{
            position: 'absolute',
            top: 1,
            left: isChecked ? 17 : 1,
            width: 16,
            height: 16,
            borderRadius: 'var(--ui-radius-full)',
            backgroundColor: c.thumb,
            boxShadow: '0 0.5px 1.5px ' + c.shadow,
          }}
        />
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
