// NavRail.Item as a Paper component: a view of nav-rail.tsx (ADR 0034), not
// distributed. The row's name is not visible, so it is not drawn: code needs one
// in `label`, and shows it on hover.
// Drawn at the default density; the compact row is not.
const COLOR = {
  light: {
    ink: 'var(--ui-nav-ink-muted)',
    disabled: 'var(--ui-nav-ink-disabled)',
    hover: 'var(--ui-nav-hover-bg)',
    current: 'var(--ui-nav-active-bg)',
    gap: 'var(--ui-bg-base)',
    focus: 'var(--ui-focus-ring-color)',
  },
  dark: {
    ink: 'var(--ui-dark-nav-ink-muted)',
    disabled: 'var(--ui-dark-nav-ink-disabled)',
    hover: 'var(--ui-dark-nav-hover-bg)',
    current: 'var(--ui-dark-nav-active-bg)',
    gap: 'var(--ui-dark-bg-base)',
    focus: 'var(--ui-dark-focus-ring-color)',
  },
};

// Griddy Home.
const HOME = 'M19.75 21H14v-5.005a2 2 0 1 0-4 0V21H4.25C3.56 21 3 20.44 3 19.75v-9.315l8.13-7.885a1.24 1.24 0 0 1 1.74 0L21 10.435v9.315c0 .69-.56 1.25-1.25 1.25Zm-4.25-1.5h4v-8.435L12 3.795 4.5 11.07v8.435h4V16c0-1.93 1.57-3.5 3.5-3.5s3.5 1.57 3.5 3.5v3.505-.005Z';

export default function NavRailItem({
  isCurrent = false,
  isDisabled = false,
  state = 'rest',
  scheme = 'light',
  icon = (
    <svg layer-name="Home" width="16" height="16" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
      <path d={HOME} style={{ fill: isDisabled ? COLOR[scheme].disabled : COLOR[scheme].ink }} />
    </svg>
  ),
}: {
  /** The page the reader is on. */
  isCurrent?: boolean;
  isDisabled?: boolean;
  /** Paper only. In code this comes from the pointer and keyboard. */
  state?: 'rest' | 'hover' | 'focus';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
  /** 16px, in --ui-nav-ink-muted. */
  icon?: JSX.Element;
}) {
  const c = COLOR[scheme];
  const rested = isCurrent && !isDisabled ? c.current : 'transparent';

  return (
    <div
      layer-name="Nav rail item"
      style={{
        display: 'flex',
        flexShrink: 0,
        alignSelf: 'center',
        alignItems: 'center',
        justifyContent: 'center',
        boxSizing: 'border-box',
        width: 'var(--ui-nav-rail-item-size)',
        height: 'var(--ui-nav-rail-item-size)',
        borderRadius: 'var(--ui-radius-md)',
        backgroundColor: state === 'hover' && !isCurrent && !isDisabled ? c.hover : rested,
        ...(state === 'focus' ? { boxShadow: '0 0 0 2px ' + c.gap + ', 0 0 0 4px ' + c.focus } : {}),
      }}
    >
      {icon}
    </div>
  );
}
