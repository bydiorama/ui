// Menu.Content as a Paper component: a view of menu.tsx (ADR 0034), not distributed.
// Context Menu opens the same panel. Place it 8px from its trigger.
// The shadow is --ui-shadow-md, which Paper cannot hold as a token.
import MenuItem from './menu-item.paper.tsx';

const COLOR = {
  light: {
    fill: 'var(--ui-bg-surface)',
    edge: 'var(--ui-border-subtle)',
    shadowFar: 'color-mix(in srgb, var(--ui-text-primary) 14%, transparent)',
    shadowNear: 'color-mix(in srgb, var(--ui-text-primary) 8%, transparent)',
  },
  dark: {
    fill: 'var(--ui-dark-bg-surface)',
    edge: 'var(--ui-dark-border-subtle)',
    shadowFar: 'color-mix(in srgb, var(--ui-dark-bg-base) 22.4%, transparent)',
    shadowNear: 'color-mix(in srgb, var(--ui-dark-bg-base) 12.8%, transparent)',
  },
};

export default function Menu({
  scheme = 'light',
  children = [
    <MenuItem key="first">Rename</MenuItem>,
    <MenuItem key="second">Duplicate</MenuItem>,
    <MenuItem key="third">Archive</MenuItem>,
  ],
}: {
  /** Paper only. In code this comes from the page. Set it on each item too. */
  scheme?: 'light' | 'dark';
  /** Menu items, groups and separators. */
  children?: JSX.Element[];
}) {
  const c = COLOR[scheme];

  return (
    <div
      layer-name="Menu"
      style={{
        display: 'flex',
        flexDirection: 'column',
        boxSizing: 'border-box',
        width: 'fit-content',
        minWidth: 224,
        padding: 'var(--ui-space-xs)',
        border: '1px solid ' + c.edge,
        borderRadius: 'var(--ui-radius-md)',
        backgroundColor: c.fill,
        boxShadow: '0 1px 3px ' + c.shadowFar + ', 0 0.5px 1.5px ' + c.shadowNear,
      }}
    >
      {children}
    </div>
  );
}
