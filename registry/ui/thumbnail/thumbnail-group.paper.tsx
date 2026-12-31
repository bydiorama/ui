// Thumbnail.Group as a Paper component: a view of thumbnail.tsx (ADR 0034), not distributed.
import Thumbnail from './thumbnail.paper.tsx';

const COLOR = {
  light: { well: 'var(--ui-bg-sunken)', ink: 'var(--ui-text-muted)' },
  dark: { well: 'var(--ui-dark-bg-sunken)', ink: 'var(--ui-dark-text-muted)' },
};

export default function ThumbnailGroup({
  isStacked = false,
  max = 0,
  state = 'rest',
  scheme = 'light',
  children = [<Thumbnail key="first" />, <Thumbnail key="second" />, <Thumbnail key="third" />],
}: {
  /** Overlaps the tiles by 4px. */
  isStacked?: boolean;
  /** How many to show before the rest become +N. 0 shows all; in code, leave it out. */
  max?: number;
  /** Paper only. Hover spreads a stack; in code this comes from the pointer and keyboard. */
  state?: 'rest' | 'hover';
  /** Paper only. In code this comes from the page. Set it on each thumbnail too. */
  scheme?: 'light' | 'dark';
  children?: JSX.Element[];
}) {
  const c = COLOR[scheme];
  // Paper hands over an emptied slot as null.
  const all = children ?? [];
  const shown = max > 0 ? all.slice(0, max) : all;
  const hidden = all.length - shown.length;
  const overlap = isStacked && state === 'rest' ? -4 : 0;

  return (
    <span
      layer-name="Thumbnail group"
      style={{ display: 'flex', alignItems: 'flex-start', width: 'fit-content', gap: isStacked ? 0 : 'var(--ui-space-xs)' }}
    >
      {shown.map((child, i) => (
        <span key={child.key ?? i} layer-name="Seat" style={{ display: 'flex', flexShrink: 0, marginLeft: i === 0 ? 0 : overlap }}>
          {child}
        </span>
      ))}
      {hidden > 0 && (
        <span
          layer-name="Overflow"
          style={{
            position: 'relative',
            display: 'flex',
            flexShrink: 0,
            alignItems: 'center',
            justifyContent: 'center',
            width: 48,
            height: 48,
            marginLeft: overlap,
            borderRadius: 'var(--ui-radius-md)',
            outline: '1.5px solid ' + c.well,
            outlineOffset: '-1.5px',
            backgroundColor: c.well,
          }}
        >
          <span
            layer-name="Count"
            style={{
              fontFamily: 'var(--ui-font-body)',
              fontSize: 'var(--ui-text-label-sm)',
              fontWeight: 'var(--ui-text-label-sm-weight)' as never,
              lineHeight: 'var(--ui-text-label-sm-leading)',
              letterSpacing: 'var(--ui-text-label-sm-tracking)',
              color: c.ink,
            }}
          >
            {'+' + hidden}
          </span>
        </span>
      )}
    </span>
  );
}
