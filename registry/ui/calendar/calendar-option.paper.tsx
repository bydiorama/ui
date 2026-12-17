// One month or year in a Calendar's open select, as a Paper component: a view of
// calendar.tsx (ADR 0034), not distributed. It fills the column it is in.
const COLOR = {
  light: {
    fill: 'var(--ui-bg-elevated)',
    hover: 'var(--ui-bg-hover)',
    selected: 'var(--ui-bg-accent-subtle)',
    ink: 'var(--ui-text-muted)',
    strong: 'var(--ui-text-primary)',
    today: 'var(--ui-border-control)',
    gap: 'var(--ui-bg-base)',
    focus: 'var(--ui-focus-ring-color)',
  },
  dark: {
    fill: 'var(--ui-dark-bg-elevated)',
    hover: 'var(--ui-dark-bg-hover)',
    selected: 'var(--ui-dark-bg-accent-subtle)',
    ink: 'var(--ui-dark-text-muted)',
    strong: 'var(--ui-dark-text-primary)',
    today: 'var(--ui-dark-border-control)',
    gap: 'var(--ui-dark-bg-base)',
    focus: 'var(--ui-dark-focus-ring-color)',
  },
};

export default function CalendarOption({
  children = 'August',
  isSelected = false,
  isCurrent = false,
  state = 'rest',
  scheme = 'light',
}: {
  /** @label Name */
  children?: string;
  isSelected?: boolean;
  /** The month or year that today is in. */
  isCurrent?: boolean;
  /** Paper only. In code this comes from the pointer and keyboard. */
  state?: 'rest' | 'hover' | 'focus';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
}) {
  const c = COLOR[scheme];
  const resting = isSelected ? c.selected : c.fill;
  const ink = isSelected || state === 'hover' ? c.strong : c.ink;

  return (
    <div
      layer-name="Calendar option"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexGrow: 1,
        flexBasis: 0,
        boxSizing: 'border-box',
        minHeight: 32,
        paddingInline: 'var(--ui-space-md)',
        paddingBlock: 'var(--ui-space-sm)',
        borderRadius: 'var(--ui-radius-md)',
        backgroundColor: state === 'hover' && !isSelected ? c.hover : resting,
        ...(isCurrent && state !== 'focus' ? { outline: '1px solid ' + c.today } : {}),
        ...(state === 'focus' ? { boxShadow: '0 0 0 2px ' + c.gap + ', 0 0 0 4px ' + c.focus } : {}),
      }}
    >
      <span
        layer-name="Name"
        style={{
          fontFamily: 'var(--ui-font-body)',
          fontSize: 'var(--ui-text-button-sm)',
          fontWeight: (isSelected ? 'var(--ui-weight-bold)' : 'var(--ui-weight-medium)') as never,
          lineHeight: 'var(--ui-text-button-sm-leading)',
          letterSpacing: 'var(--ui-text-button-sm-tracking)',
          color: ink,
        }}
      >
        {children}
      </span>
    </div>
  );
}
