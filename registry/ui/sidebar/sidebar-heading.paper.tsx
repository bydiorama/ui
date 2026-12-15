// Sidebar.Heading as a Paper component: a view of sidebar.tsx (ADR 0034), not
// distributed.
const COLOR = {
  light: { ink: 'var(--ui-nav-ink-muted)' },
  dark: { ink: 'var(--ui-dark-nav-ink-muted)' },
};

const BUTTON_SM = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-button-sm)',
  fontWeight: 'var(--ui-text-button-sm-weight)' as never,
  lineHeight: 'var(--ui-text-button-sm-leading)',
  letterSpacing: 'var(--ui-text-button-sm-tracking)',
};

export default function SidebarHeading({
  children = 'Select brand',
  scheme = 'light',
}: {
  /** @label Label */
  children?: string;
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
}) {
  return (
    <div
      layer-name="Sidebar heading"
      style={{ display: 'flex', flexShrink: 0, boxSizing: 'border-box', width: '100%', paddingInline: 'var(--ui-row-inset)', paddingBlock: 'var(--ui-row-block-inset)' }}
    >
      <span layer-name="Label" style={{ ...BUTTON_SM, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: COLOR[scheme].ink }}>
        {children}
      </span>
    </div>
  );
}
