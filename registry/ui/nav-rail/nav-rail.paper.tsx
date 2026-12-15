// NavRail as a Paper component: a view of nav-rail.tsx (ADR 0034), not
// distributed. It is as tall as its rows, or as the height set on the instance.
// Three parts are layout, so they are frames and not components: NavRail.Section
// is a column of items with --ui-space-xs between them, NavRail.Slot a 32px square
// around one control, and NavRail.Spacer an empty frame that fills.
import NavRailItem from './nav-rail-item.paper.tsx';

const COLOR = {
  light: { fill: 'var(--ui-nav-bg)' },
  dark: { fill: 'var(--ui-dark-nav-bg)' },
};

export default function NavRail({
  scheme = 'light',
  children = [<NavRailItem key="1" scheme={scheme} isCurrent />, <NavRailItem key="2" scheme={scheme} />, <NavRailItem key="3" scheme={scheme} />],
}: {
  /** Paper only. In code this comes from the page. Set it on each item too. */
  scheme?: 'light' | 'dark';
  /** Nav rail items and frames of them. */
  children?: JSX.Element[];
}) {
  return (
    <div
      layer-name="Nav rail"
      style={{
        display: 'flex',
        flexDirection: 'column',
        flexShrink: 0,
        boxSizing: 'border-box',
        width: 'var(--ui-nav-rail-width)',
        overflow: 'clip',
        borderRadius: 'var(--ui-radius-lg)',
        backgroundColor: COLOR[scheme].fill,
      }}
    >
      <div layer-name="Body" style={{ display: 'flex', flexDirection: 'column', flexGrow: 1, minHeight: 0, gap: 'var(--ui-space-md)', padding: 'var(--ui-space-sm)' }}>
        {children}
      </div>
    </div>
  );
}
