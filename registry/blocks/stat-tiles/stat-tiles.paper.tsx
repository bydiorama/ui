// StatTiles as a Paper component: a view of stat-tiles.tsx (ADR 0034), not
// distributed.
import StatDelta from './stat-delta.paper.tsx';
import StatTile from './stat-tile.paper.tsx';

const COLOR = {
  light: {
    fill: 'var(--ui-bg-surface)',
    edge: 'var(--ui-border-subtle)',
  },
  dark: {
    fill: 'var(--ui-dark-bg-surface)',
    edge: 'var(--ui-dark-border-subtle)',
  },
};

export default function StatTiles({
  scheme = 'light',
  children = [
    <StatTile key="1" scheme={scheme} share="third" />,
    <StatTile key="2" scheme={scheme} share="third" hasStartLine label="Orders" value="312" delta={<StatDelta scheme={scheme} change="4%" direction="down" />} />,
    <StatTile key="3" scheme={scheme} share="third" hasStartLine label="Refunds" value="9" delta={<StatDelta scheme={scheme} direction="flat" />} />,
  ],
}: {
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
  /** Stat tiles, whose shares fill a row. */
  children?: JSX.Element[];
}) {
  const c = COLOR[scheme];

  return (
    <div
      layer-name="Stat tiles"
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        boxSizing: 'border-box',
        width: '100%',
        border: '1px solid ' + c.edge,
        borderRadius: 'var(--ui-radius-md)',
        backgroundColor: c.fill,
      }}
    >
      {children}
    </div>
  );
}
