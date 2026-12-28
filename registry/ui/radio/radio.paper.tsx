// Radio as a Paper component: a view of radio.tsx (ADR 0034), not distributed.
// In code the option reads its selection and the group's error from Radio.Group;
// a Paper component cannot, so set them here.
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
    danger: 'var(--ui-intent-danger-fg)',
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
    danger: 'var(--ui-dark-intent-danger-fg)',
    focus: 'var(--ui-dark-border-focus)',
    ringGap: 'var(--ui-dark-bg-base)',
    ring: 'var(--ui-dark-focus-ring-color)',
  },
};

export default function Radio({
  children = 'Everyone in the workspace',
  isSelected = false,
  description = '',
  isDisabled = false,
  isInvalid = false,
  state = 'rest',
  scheme = 'light',
}: {
  /** @label Label */
  children?: string;
  /** Set this on one option per group. In code the group's value decides it. */
  isSelected?: boolean;
  /** Empty hides it. In code, leave it out. */
  description?: string;
  isDisabled?: boolean;
  /** Set it on every option of a group that has an error. In code this is set on the group. */
  isInvalid?: boolean;
  /** Paper only. In code this comes from the pointer and keyboard. */
  state?: 'rest' | 'hover' | 'focus';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
}) {
  const c = COLOR[scheme];
  const isHover = state === 'hover';
  const hasDescription = description !== '';

  let fill = c.surface;
  let edge = isInvalid ? c.danger : isHover ? c.edgeStrong : c.edgeControl;
  if (isSelected) {
    fill = isHover ? c.accentHover : c.accent;
    edge = fill;
  }
  if (isDisabled) {
    fill = c.sunken;
    edge = c.edgeSubtle;
  }
  const isFocus = state === 'focus' && !isDisabled;
  if (isFocus) edge = c.focus;

  return (
    <label
      layer-name="Radio"
      style={{
        display: 'flex',
        alignItems: hasDescription ? 'flex-start' : 'center',
        boxSizing: 'border-box',
        minWidth: 0,
        gap: 'var(--ui-space-sm)',
        minHeight: 'var(--ui-choice-row-min-height)',
      }}
    >
      <span
        layer-name="Circle"
        style={{
          display: 'flex',
          flexShrink: 0,
          alignItems: 'center',
          justifyContent: 'center',
          boxSizing: 'border-box',
          width: 18,
          height: 18,
          borderRadius: 'var(--ui-radius-full)',
          border: '1px solid ' + edge,
          backgroundColor: fill,
          ...(isFocus ? { boxShadow: '0 0 0 2px ' + c.ringGap + ', 0 0 0 4px ' + c.ring } : {}),
        }}
      >
        {isSelected && (
          <span layer-name="Dot" style={{ flexShrink: 0, width: 8, height: 8, borderRadius: 'var(--ui-radius-full)', backgroundColor: isDisabled ? c.disabled : c.onAccent }} />
        )}
      </span>
      <span layer-name="Text" style={{ display: 'flex', flexDirection: 'column', minWidth: 0, gap: 'var(--ui-space-xs)' }}>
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
              fontSize: 'var(--ui-text-caption)',
              fontWeight: 'var(--ui-text-caption-weight)' as never,
              lineHeight: 'var(--ui-text-caption-leading)',
              letterSpacing: 'var(--ui-text-caption-tracking)',
              color: isDisabled ? c.disabled : c.muted,
            }}
          >
            {description}
          </span>
        )}
      </span>
    </label>
  );
}
