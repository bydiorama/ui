// StatDelta as a Paper component: a view of stat-tiles.tsx (ADR 0034), not
// distributed. Code formats the change and reads its direction off the number; here
// the change is text.
const COLOR = {
  light: {
    good: 'var(--ui-intent-success-fg)',
    bad: 'var(--ui-intent-danger-fg)',
    flat: 'var(--ui-text-muted)',
  },
  dark: {
    good: 'var(--ui-dark-intent-success-fg)',
    bad: 'var(--ui-dark-intent-danger-fg)',
    flat: 'var(--ui-dark-text-muted)',
  },
};

const LABEL_SM = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-label-sm)',
  fontWeight: 'var(--ui-text-label-sm-weight)' as never,
  lineHeight: 'var(--ui-text-label-sm-leading)',
  letterSpacing: 'var(--ui-text-label-sm-tracking)',
};
const FOOTNOTE = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-footnote)',
  fontWeight: 'var(--ui-text-footnote-weight)' as never,
  lineHeight: 'var(--ui-text-footnote-leading)',
  letterSpacing: 'var(--ui-text-footnote-tracking)',
};

// Griddy TrendUp.
const UP =
  'M20.75 5H15.5v1.5h3.94l-5.94 5.94-3.5-3.5-8.03 8.03 1.06 1.06L10 11.06l3.5 3.5 7-7v3.94H22V6.25C22 5.56 21.44 5 20.75 5Z';
// Griddy TrendDown.
const DOWN =
  'M20.5 12.5v3.94l-7-7-3.5 3.5-6.97-6.97-1.06 1.06L10 15.06l3.5-3.5 5.94 5.94H15.5V19h5.25c.69 0 1.25-.56 1.25-1.25V12.5h-1.5Z';
// Griddy Minus.
const FLAT =
  'M20 11.25H4v1.5h16v-1.5Z';

export default function StatDelta({
  change = '12%',
  direction = 'up',
  comparison = 'vs last month',
  polarity = 'up-is-good',
  flatLabel = 'No change',
  scheme = 'light',
}: {
  /** As in 12%, or 3 pp. Never a sign: the arrow says which way. Not drawn when flat. */
  change?: string;
  direction?: 'up' | 'down' | 'flat';
  comparison?: string;
  /** Which way is good news. */
  polarity?: 'up-is-good' | 'down-is-good';
  /** Before the comparison, when flat. */
  flatLabel?: string;
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
}) {
  const c = COLOR[scheme];
  const isFlat = direction === 'flat';
  const ink = isFlat ? c.flat : (direction === 'up') === (polarity === 'up-is-good') ? c.good : c.bad;

  return (
    <div layer-name="Stat delta" style={{ display: 'flex', alignItems: 'center', gap: 'var(--ui-space-xs)' }}>
      <svg layer-name="Trend" width="16" height="16" viewBox="0 0 24 24" fill={ink} style={{ flexShrink: 0 }}>
        <path d={direction === 'up' ? UP : direction === 'down' ? DOWN : FLAT} />
      </svg>
      {!isFlat && (
        <span layer-name="Change" style={{ ...LABEL_SM, fontVariantNumeric: 'tabular-nums', color: ink }}>
          {change}
        </span>
      )}
      <span layer-name="Comparison" style={{ ...FOOTNOTE, color: c.flat }}>
        {isFlat ? flatLabel + ' ' + comparison : comparison}
      </span>
    </div>
  );
}
