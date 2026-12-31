// One day of a Calendar as a Paper component: a view of calendar.tsx (ADR 0034),
// not distributed. It fills the column it is in; Calendar sets it in seven.
const COLOR = {
  light: {
    fill: 'var(--ui-bg-elevated)',
    hover: 'var(--ui-bg-hover)',
    selected: 'var(--ui-bg-accent-subtle)',
    off: 'var(--ui-bg-sunken)',
    ink: 'var(--ui-text-muted)',
    strong: 'var(--ui-text-primary)',
    inkOff: 'var(--ui-text-disabled)',
    today: 'var(--ui-border-control)',
    gap: 'var(--ui-bg-base)',
    focus: 'var(--ui-focus-ring-color)',
  },
  dark: {
    fill: 'var(--ui-dark-bg-elevated)',
    hover: 'var(--ui-dark-bg-hover)',
    selected: 'var(--ui-dark-bg-accent-subtle)',
    off: 'var(--ui-dark-bg-sunken)',
    ink: 'var(--ui-dark-text-muted)',
    strong: 'var(--ui-dark-text-primary)',
    inkOff: 'var(--ui-dark-text-disabled)',
    today: 'var(--ui-dark-border-control)',
    gap: 'var(--ui-dark-bg-base)',
    focus: 'var(--ui-dark-focus-ring-color)',
  },
};

export default function CalendarDay({
  children = '12',
  isSelected = false,
  isToday = false,
  isDisabled = false,
  state = 'rest',
  scheme = 'light',
}: {
  /** @label Day */
  children?: string;
  isSelected?: boolean;
  isToday?: boolean;
  /** It stays in reach of the keyboard, so it can be read. */
  isDisabled?: boolean;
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
      layer-name="Calendar day"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexGrow: 1,
        flexBasis: 0,
        boxSizing: 'border-box',
        // Seven columns of the 288px grid, 4px apart, and square.
        height: 264 / 7,
        borderRadius: 'var(--ui-radius-md)',
        backgroundColor: isDisabled ? c.off : state === 'hover' && !isSelected ? c.hover : resting,
        ...(isToday && state !== 'focus' ? { outline: '1px solid ' + c.today } : {}),
        ...(state === 'focus' ? { boxShadow: '0 0 0 2px ' + c.gap + ', 0 0 0 4px ' + c.focus } : {}),
      }}
    >
      <span
        layer-name="Number"
        style={{
          fontFamily: 'var(--ui-font-body)',
          fontSize: 'var(--ui-text-button-sm)',
          fontWeight: (isSelected ? 'var(--ui-weight-bold)' : 'var(--ui-weight-medium)') as never,
          lineHeight: 'var(--ui-text-button-sm-leading)',
          letterSpacing: 'var(--ui-text-button-sm-tracking)',
          color: isDisabled ? c.inkOff : ink,
        }}
      >
        {children}
      </span>
    </div>
  );
}
