// StatTiles.Tile as a Paper component: a view of stat-tiles.tsx (ADR 0034), not
// distributed. Code lays the tiles out by their number and the width; here each
// tile says its share of the row and the lines it has.
import StatDelta from './stat-delta.paper.tsx';

const COLOR = {
  light: {
    edge: 'var(--ui-border-subtle)',
    primary: 'var(--ui-text-primary)',
    muted: 'var(--ui-text-muted)',
    well: 'var(--ui-bg-sunken)',
  },
  dark: {
    edge: 'var(--ui-dark-border-subtle)',
    primary: 'var(--ui-dark-text-primary)',
    muted: 'var(--ui-dark-text-muted)',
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
const FOOTNOTE = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-footnote)',
  fontWeight: 'var(--ui-text-footnote-weight)' as never,
  lineHeight: 'var(--ui-text-footnote-leading)',
  letterSpacing: 'var(--ui-text-footnote-tracking)',
};

// A little under the share, then grown to fill the row: Paper rounds a tile up to a whole pixel, and the last one would wrap.
const SHARE = { full: '100%', half: '49.5%', third: '33%', quarter: '24.5%' };

export default function StatTile({
  label = 'Sign-ups',
  value = '1,284',
  share = 'full',
  hasStartLine = false,
  hasTopLine = false,
  isTrendUnder = false,
  emptyText = 'No reading yet',
  isLoading = false,
  scheme = 'light',
  delta = <StatDelta scheme={scheme} />,
  trend,
}: {
  label?: string;
  /** Empty shows the empty text. In code it is then null. */
  value?: string;
  /** Of the row. In code it comes from how many tiles there are, and the width. */
  share?: 'full' | 'half' | 'third' | 'quarter';
  /** Set it on every tile that is not the first in its row. Code does it. */
  hasStartLine?: boolean;
  /** Set it on every tile under another row. Code does it. */
  hasTopLine?: boolean;
  /** Set it on a tile narrower than 268px. Code does it. */
  isTrendUnder?: boolean;
  /** Only with no value. */
  emptyText?: string;
  isLoading?: boolean;
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
  /** A Stat delta. */
  delta?: JSX.Element;
  /** A Sparkline, at the end. */
  trend?: JSX.Element;
}) {
  const c = COLOR[scheme];
  const isEmpty = !isLoading && value === '';

  return (
    <div
      layer-name="Stat tile"
      style={{
        display: 'flex',
        flexGrow: share === 'full' ? 0 : 1,
        flexShrink: 0,
        flexDirection: isTrendUnder ? 'column' : 'row',
        alignItems: isTrendUnder ? 'flex-start' : 'flex-end',
        boxSizing: 'border-box',
        width: SHARE[share],
        gap: 'var(--ui-space-lg)',
        padding: 'var(--ui-space-xl)',
        borderStyle: 'solid',
        borderColor: c.edge,
        borderTopWidth: hasTopLine ? 1 : 0,
        borderRightWidth: 0,
        borderBottomWidth: 0,
        borderLeftWidth: hasStartLine ? 1 : 0,
      }}
    >
      <div layer-name="Reading" style={{ display: 'flex', flexDirection: 'column', ...(isTrendUnder ? { width: '100%' } : { flexGrow: 1, flexShrink: 1, flexBasis: 0 }), alignSelf: 'flex-start', minWidth: 0, gap: 'var(--ui-space-xs)' }}>
        <span layer-name="Label" style={{ ...FOOTNOTE, color: c.muted }}>
          {label}
        </span>
        <div layer-name="Value place" style={{ display: 'flex', alignItems: 'center', height: 30 }}>
          {isLoading ? (
            <div layer-name="Value loading" style={{ width: 96, height: 24, borderRadius: 'var(--ui-radius-sm)', backgroundColor: c.well }} />
          ) : (
            <span layer-name="Value" style={{ ...FIGURE, ...(isEmpty ? {} : { fontVariantNumeric: 'tabular-nums' }), color: isEmpty ? c.muted : c.primary }}>
              {isEmpty ? '—' : value}
            </span>
          )}
        </div>
        {isLoading && (
          <div layer-name="Delta place" style={{ display: 'flex', alignItems: 'center', height: 16 }}>
            <div layer-name="Delta loading" style={{ width: 72, height: 12, borderRadius: 'var(--ui-radius-sm)', backgroundColor: c.well }} />
          </div>
        )}
        {isEmpty && (
          <span layer-name="Empty text" style={{ ...FOOTNOTE, color: c.muted }}>
            {emptyText}
          </span>
        )}
        {!isLoading && !isEmpty && delta}
      </div>
      {!isLoading && !isEmpty && trend}
    </div>
  );
}
