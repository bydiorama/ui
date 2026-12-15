// Tabs.List as a Paper component: a view of tabs.tsx (ADR 0034), not distributed.
import Tab from './tabs-tab.paper.tsx';

const COLOR = {
  light: { surface: 'var(--ui-bg-surface)', edge: 'var(--ui-border-subtle)' },
  dark: { surface: 'var(--ui-dark-bg-surface)', edge: 'var(--ui-dark-border-subtle)' },
};

export default function TabsList({
  variant = 'enclosed',
  orientation = 'horizontal',
  scheme = 'light',
  children = [
    <Tab key="overview" isSelected>
      Overview
    </Tab>,
    <Tab key="files" count="12">
      Files
    </Tab>,
    <Tab key="activity">Activity</Tab>,
  ],
}: {
  /** In code this is set on Tabs. Set it on each tab too. */
  variant?: 'enclosed' | 'ghost';
  /** In code this is set on Tabs. Set it on each tab too. */
  orientation?: 'horizontal' | 'vertical';
  /** Paper only. In code this comes from the page. Set it on each tab too. */
  scheme?: 'light' | 'dark';
  children?: JSX.Element[];
}) {
  const c = COLOR[scheme];
  const isEnclosed = variant === 'enclosed';
  const isVertical = orientation === 'vertical';

  return (
    <div
      layer-name="Tabs list"
      style={{
        display: 'flex',
        flexDirection: isVertical ? 'column' : 'row',
        justifyContent: isVertical ? 'flex-start' : 'center',
        boxSizing: 'border-box',
        gap: 'var(--ui-space-xs)',
        padding: 3,
        width: isEnclosed ? '100%' : 'fit-content',
        borderRadius: 'var(--ui-radius-md)',
        backgroundColor: isEnclosed ? c.surface : 'transparent',
        border: isEnclosed ? '1.5px solid ' + c.edge : 'none',
      }}
    >
      {children}
    </div>
  );
}
