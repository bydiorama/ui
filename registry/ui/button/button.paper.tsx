// Button as a Paper component: a view of button.tsx (ADR 0034), not distributed.
// Not drawn: the press scale, and the hover a ghost takes on an elevated surface.
const NONE = 'transparent';

const COLOR = {
  light: {
    accent: 'var(--ui-bg-accent)',
    accentHover: 'var(--ui-bg-accent-hover)',
    accentActive: 'var(--ui-bg-accent-active)',
    onAccent: 'var(--ui-text-on-accent)',
    elevated: 'var(--ui-bg-elevated)',
    primary: 'var(--ui-text-primary)',
    secondary: 'var(--ui-text-secondary)',
    muted: 'var(--ui-text-muted)',
    disabled: 'var(--ui-text-disabled)',
    edgeSubtle: 'var(--ui-border-subtle)',
    edgeDefault: 'var(--ui-border-default)',
    edgeControl: 'var(--ui-border-control)',
    edgeStrong: 'var(--ui-border-strong)',
    focus: 'var(--ui-border-focus)',
    danger: 'var(--ui-intent-danger-bg)',
    dangerHover: 'var(--ui-intent-danger-bg-hover)',
    dangerEdge: 'var(--ui-intent-danger-border)',
    onDanger: 'var(--ui-text-on-danger-subtle)',
    inverse: 'var(--ui-text-inverse)',
    inverseMuted: 'var(--ui-text-inverse-muted)',
    inverseHover: 'var(--ui-bg-inverse-hover)',
    inverseActive: 'var(--ui-bg-inverse-active)',
  },
  dark: {
    accent: 'var(--ui-dark-bg-accent)',
    accentHover: 'var(--ui-dark-bg-accent-hover)',
    accentActive: 'var(--ui-dark-bg-accent-active)',
    onAccent: 'var(--ui-dark-text-on-accent)',
    elevated: 'var(--ui-dark-bg-elevated)',
    primary: 'var(--ui-dark-text-primary)',
    secondary: 'var(--ui-dark-text-secondary)',
    muted: 'var(--ui-dark-text-muted)',
    disabled: 'var(--ui-dark-text-disabled)',
    edgeSubtle: 'var(--ui-dark-border-subtle)',
    edgeDefault: 'var(--ui-dark-border-default)',
    edgeControl: 'var(--ui-dark-border-control)',
    edgeStrong: 'var(--ui-dark-border-strong)',
    focus: 'var(--ui-dark-border-focus)',
    danger: 'var(--ui-dark-intent-danger-bg)',
    dangerHover: 'var(--ui-dark-intent-danger-bg-hover)',
    dangerEdge: 'var(--ui-dark-intent-danger-border)',
    onDanger: 'var(--ui-dark-text-on-danger-subtle)',
    inverse: 'var(--ui-dark-text-inverse)',
    inverseMuted: 'var(--ui-dark-text-inverse-muted)',
    inverseHover: 'var(--ui-dark-bg-inverse-hover)',
    inverseActive: 'var(--ui-dark-bg-inverse-active)',
  },
};

const SIZE = {
  lg: { height: 'var(--ui-control-lg-height)', inset: 'var(--ui-control-lg-inset)', block: 'var(--ui-space-md)', gap: 'var(--ui-space-sm)', text: 'var(--ui-text-button-lg)' },
  md: { height: 'var(--ui-control-md-height)', inset: 'var(--ui-control-md-inset)', block: 'var(--ui-space-sm)', gap: 'var(--ui-space-sm)', text: 'var(--ui-text-button-sm)' },
  sm: { height: 'var(--ui-control-sm-height)', inset: 'var(--ui-control-sm-inset)', block: 'var(--ui-space-xs)', gap: 'var(--ui-space-xs)', text: 'var(--ui-text-button-sm)' },
};

const RADIUS = {
  brand: { lg: 'var(--ui-control-radius-md)', md: 'var(--ui-control-radius-md)', sm: 'var(--ui-control-radius-sm)' },
  soft: { lg: 'var(--ui-radius-md)', md: 'var(--ui-radius-md)', sm: 'var(--ui-radius-sm)' },
  full: { lg: 'var(--ui-radius-full)', md: 'var(--ui-radius-full)', sm: 'var(--ui-radius-full)' },
};

type Paint = { fill: string; edge: string; ink: string };

// Each variant at rest, on hover and pressed.
function getPaints(c: typeof COLOR.light): Record<string, [Paint, Paint, Paint]> {
  const dangerHover = { fill: c.dangerHover, edge: c.dangerEdge, ink: c.onDanger };
  return {
    primary: [
      { fill: c.accent, edge: c.accent, ink: c.onAccent },
      { fill: c.accentHover, edge: c.accentHover, ink: c.onAccent },
      { fill: c.accentActive, edge: c.accentActive, ink: c.onAccent },
    ],
    secondary: [
      { fill: NONE, edge: c.edgeSubtle, ink: c.muted },
      { fill: NONE, edge: c.edgeDefault, ink: c.secondary },
      { fill: NONE, edge: c.edgeStrong, ink: c.primary },
    ],
    outline: [
      { fill: NONE, edge: c.edgeControl, ink: c.secondary },
      { fill: NONE, edge: c.edgeStrong, ink: c.secondary },
      { fill: NONE, edge: c.edgeStrong, ink: c.primary },
    ],
    ghost: [
      { fill: NONE, edge: NONE, ink: c.secondary },
      { fill: c.elevated, edge: NONE, ink: c.secondary },
      { fill: c.elevated, edge: NONE, ink: c.primary },
    ],
    danger: [{ fill: c.danger, edge: c.dangerEdge, ink: c.onDanger }, dangerHover, dangerHover],
    inverse: [
      { fill: NONE, edge: c.inverse, ink: c.inverse },
      { fill: c.inverseHover, edge: c.inverse, ink: c.inverse },
      { fill: c.inverseActive, edge: c.inverse, ink: c.inverse },
    ],
  };
}

function getDisabledPaint(variant: string, c: typeof COLOR.light): Paint {
  if (variant === 'ghost') return { fill: NONE, edge: NONE, ink: c.disabled };
  if (variant === 'inverse') return { fill: NONE, edge: c.inverseMuted, ink: c.inverseMuted };
  return { fill: c.elevated, edge: c.elevated, ink: c.disabled };
}

export default function Button({
  variant = 'primary',
  size = 'md',
  shape = 'brand',
  children = 'Button',
  isIconOnly = false,
  isBusy = false,
  isDisabled = false,
  isFullWidth = false,
  state = 'rest',
  scheme = 'light',
  icon,
  iconEnd,
}: {
  /** Inverse belongs on the inverse background only. */
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'inverse';
  size?: 'lg' | 'md' | 'sm';
  /** Brand uses the theme's control corners. In code, leave shape out for it. */
  shape?: 'brand' | 'soft' | 'full';
  /** @label Label */
  children?: string;
  /** Hides the label. In code it also needs an aria-label. */
  isIconOnly?: boolean;
  /** Shows a spinner in place of the icon. */
  isBusy?: boolean;
  isDisabled?: boolean;
  isFullWidth?: boolean;
  /** Paper only. In code this comes from the pointer and keyboard. */
  state?: 'rest' | 'hover' | 'pressed' | 'focus';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
  icon?: JSX.Element;
  iconEnd?: JSX.Element;
}) {
  const box = SIZE[size];
  const c = COLOR[scheme];
  const step = state === 'hover' ? 1 : state === 'pressed' ? 2 : 0;
  const paint = isDisabled ? getDisabledPaint(variant, c) : getPaints(c)[variant]![step];
  const ring = '2px solid ' + (variant === 'inverse' ? c.inverse : c.focus);

  return (
    <button
      layer-name="Button"
      style={{
        display: 'flex',
        flexShrink: 0,
        alignItems: 'center',
        justifyContent: 'center',
        boxSizing: 'border-box',
        gap: isIconOnly ? 0 : box.gap,
        height: box.height,
        width: isFullWidth ? '100%' : isIconOnly ? box.height : 'fit-content',
        paddingInline: isIconOnly ? 0 : box.inset,
        paddingBlock: isIconOnly ? 0 : box.block,
        border: 'none',
        borderRadius: RADIUS[shape][size],
        backgroundColor: paint.fill,
        boxShadow: 'inset 0 0 0 1.5px ' + paint.edge,
        color: paint.ink,
        ...(state === 'focus' && !isDisabled ? { outline: ring, outlineOffset: '2px' } : {}),
      }}
    >
      {isBusy ? (
        <svg layer-name="Spinner" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke={paint.ink} strokeWidth="2">
          <circle cx="8" cy="8" r="7" opacity="0.3" />
          <path d="M12.95 3.05a7 7 0 0 1 0 9.9" />
        </svg>
      ) : (
        icon
      )}
      {!isIconOnly && (
        <span
          layer-name="Label"
          style={{
            fontFamily: 'var(--ui-font-body)',
            fontSize: box.text,
            fontWeight: 'var(--ui-weight-bold)' as never,
            lineHeight: 'var(--ui-leading-flat)',
            letterSpacing: 'var(--ui-tracking-tight)',
            whiteSpace: 'nowrap',
            color: paint.ink,
          }}
        >
          {children}
        </span>
      )}
      {iconEnd}
    </button>
  );
}
