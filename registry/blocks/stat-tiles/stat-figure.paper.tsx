// StatFigure as a Paper component: a view of stat-tiles.tsx (ADR 0034), not
// distributed.
import StatDelta from './stat-delta.paper.tsx';

const COLOR = {
  light: {
    primary: 'var(--ui-text-primary)',
    well: 'var(--ui-bg-sunken)',
  },
  dark: {
    primary: 'var(--ui-dark-text-primary)',
    well: 'var(--ui-dark-bg-sunken)',
  },
};

const FIGURE = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-figure)',
  fontWeight: 'var(--ui-text-figure-weight)' as never,
  lineHeight: 'var(--ui-text-figure-leading)',
  letterSpacing: 'var(--ui-text-figure-tracking)',
};

export default function StatFigure({
  value = '1,284',
  isLoading = false,
  scheme = 'light',
  delta = <StatDelta scheme={scheme} />,
}: {
  value?: string;
  isLoading?: boolean;
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
  /** A Stat delta, after the value. */
  delta?: JSX.Element;
}) {
  const c = COLOR[scheme];

  if (isLoading) {
    return (
      <div layer-name="Stat figure" style={{ display: 'flex', alignItems: 'center', height: 30, gap: 'var(--ui-space-md)' }}>
        <div layer-name="Value loading" style={{ width: 96, height: 24, borderRadius: 'var(--ui-radius-sm)', backgroundColor: c.well }} />
        {delta && <div layer-name="Delta loading" style={{ width: 72, height: 12, borderRadius: 'var(--ui-radius-sm)', backgroundColor: c.well }} />}
      </div>
    );
  }
  return (
    <div layer-name="Stat figure" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 'var(--ui-space-md)' }}>
      <span layer-name="Value" style={{ ...FIGURE, fontVariantNumeric: 'tabular-nums', color: c.primary }}>
        {value}
      </span>
      {delta}
    </div>
  );
}
