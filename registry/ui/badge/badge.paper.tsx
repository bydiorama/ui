// Badge as a Paper component: a view of badge.tsx (ADR 0034), not distributed.
const NONE = 'transparent';

const COLOR = {
  light: {
    accent: 'var(--ui-bg-accent)',
    onAccent: 'var(--ui-text-on-accent)',
    base: 'var(--ui-bg-base)',
    sunken: 'var(--ui-bg-sunken)',
    edge: 'var(--ui-border-subtle)',
    muted: 'var(--ui-text-muted)',
    info: 'var(--ui-intent-info-bg)',
    onInfo: 'var(--ui-intent-info-fg)',
    success: 'var(--ui-intent-success-bg)',
    onSuccess: 'var(--ui-intent-success-fg)',
    warning: 'var(--ui-intent-warning-bg)',
    onWarning: 'var(--ui-intent-warning-fg)',
    danger: 'var(--ui-intent-danger-bg)',
    onDanger: 'var(--ui-text-on-danger-subtle)',
  },
  dark: {
    accent: 'var(--ui-dark-bg-accent)',
    onAccent: 'var(--ui-dark-text-on-accent)',
    base: 'var(--ui-dark-bg-base)',
    sunken: 'var(--ui-dark-bg-sunken)',
    edge: 'var(--ui-dark-border-subtle)',
    muted: 'var(--ui-dark-text-muted)',
    info: 'var(--ui-dark-intent-info-bg)',
    onInfo: 'var(--ui-dark-intent-info-fg)',
    success: 'var(--ui-dark-intent-success-bg)',
    onSuccess: 'var(--ui-dark-intent-success-fg)',
    warning: 'var(--ui-dark-intent-warning-bg)',
    onWarning: 'var(--ui-dark-intent-warning-fg)',
    danger: 'var(--ui-dark-intent-danger-bg)',
    onDanger: 'var(--ui-dark-text-on-danger-subtle)',
  },
};

export default function Badge({
  children = 'Badge',
  intent = 'none',
  isSelected = false,
  size = 'sm',
  shape = 'full',
  scheme = 'light',
  icon,
  iconEnd,
}: {
  /** @label Label */
  children?: string;
  /** A status. None makes it a choice, set with Is selected. In code, leave intent out for none. */
  intent?: 'none' | 'neutral' | 'info' | 'success' | 'warning' | 'danger';
  /** A choice. Only without an intent. */
  isSelected?: boolean;
  size?: 'md' | 'sm';
  shape?: 'soft' | 'full';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
  /** Before the label. 16px at md, 12px at sm. */
  icon?: JSX.Element;
  /** 16px at md, 12px at sm. */
  iconEnd?: JSX.Element;
}) {
  const c = COLOR[scheme];
  const look = {
    none: isSelected ? { fill: c.accent, edge: c.accent, ink: c.onAccent } : { fill: c.base, edge: c.edge, ink: c.muted },
    neutral: { fill: c.sunken, edge: c.edge, ink: c.muted },
    info: { fill: c.info, edge: NONE, ink: c.onInfo },
    success: { fill: c.success, edge: NONE, ink: c.onSuccess },
    warning: { fill: c.warning, edge: NONE, ink: c.onWarning },
    danger: { fill: c.danger, edge: NONE, ink: c.onDanger },
  }[intent];

  return (
    <span
      layer-name="Badge"
      style={{
        display: 'flex',
        flexShrink: 0,
        alignItems: 'center',
        boxSizing: 'border-box',
        width: 'fit-content',
        minHeight: size === 'md' ? 28 : 22,
        gap: 'var(--ui-space-xs)',
        paddingInline: 'var(--ui-space-sm)',
        borderRadius: shape === 'full' ? 'var(--ui-radius-full)' : 'var(--ui-radius-sm)',
        border: '1.5px solid ' + look.edge,
        backgroundColor: look.fill,
      }}
    >
      {icon}
      <span
        layer-name="Label"
        style={{
          fontFamily: 'var(--ui-font-body)',
          fontSize: 'var(--ui-text-label-sm)',
          fontWeight: 'var(--ui-text-label-sm-weight)' as never,
          lineHeight: 'var(--ui-text-label-sm-leading)',
          letterSpacing: 'var(--ui-text-label-sm-tracking)',
          whiteSpace: 'nowrap',
          color: look.ink,
        }}
      >
        {children}
      </span>
      {iconEnd}
    </span>
  );
}
