// The 32px chrome control as a Paper component: a view of chrome-control.ts
// (ADR 0034), not distributed. Code has a class recipe for it rather than a
// component, put on a <button>: Header.MenuButton, a back arrow, a Sheet's close.
const COLOR = {
  light: {
    fill: 'var(--ui-bg-elevated)',
    hover: 'var(--ui-bg-hover)',
    pressed: 'var(--ui-bg-active)',
    off: 'var(--ui-bg-sunken)',
    ink: 'var(--ui-text-primary)',
    inkOff: 'var(--ui-text-disabled)',
    gap: 'var(--ui-bg-base)',
    focus: 'var(--ui-focus-ring-color)',
  },
  dark: {
    fill: 'var(--ui-dark-bg-elevated)',
    hover: 'var(--ui-dark-bg-hover)',
    pressed: 'var(--ui-dark-bg-active)',
    off: 'var(--ui-dark-bg-sunken)',
    ink: 'var(--ui-dark-text-primary)',
    inkOff: 'var(--ui-dark-text-disabled)',
    gap: 'var(--ui-dark-bg-base)',
    focus: 'var(--ui-dark-focus-ring-color)',
  },
};

// Griddy Menu.
const MENU = 'M21 5.5H3V7h18V5.5Zm0 5.75H3v1.5h18v-1.5ZM3 17h18v1.5H3V17Z';

export default function ChromeControl({
  disabled = false,
  state = 'rest',
  scheme = 'light',
  children = (
    <svg layer-name="Menu" width="16" height="16" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
      <path d={MENU} fillRule="evenodd" clipRule="evenodd" style={{ fill: disabled ? COLOR[scheme].inkOff : COLOR[scheme].ink }} />
    </svg>
  ),
}: {
  /** The button's own attribute. */
  disabled?: boolean;
  /** Paper only. In code this comes from the pointer and keyboard. */
  state?: 'rest' | 'hover' | 'pressed' | 'focus';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
  /** One 16px icon, in the primary ink, or the disabled ink when it is off. */
  children?: JSX.Element;
}) {
  const c = COLOR[scheme];
  const fills = { rest: c.fill, hover: c.hover, pressed: c.pressed, focus: c.fill };

  return (
    <div
      layer-name="Chrome control"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        boxSizing: 'border-box',
        width: 'var(--ui-control-md-height)',
        height: 'var(--ui-control-md-height)',
        borderRadius: 'var(--ui-radius-md)',
        backgroundColor: disabled ? c.off : fills[state],
        ...(state === 'focus' && !disabled ? { boxShadow: '0 0 0 2px ' + c.gap + ', 0 0 0 4px ' + c.focus } : {}),
      }}
    >
      {children}
    </div>
  );
}
