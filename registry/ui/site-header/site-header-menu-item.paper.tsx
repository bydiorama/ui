// One row of SiteHeader's open menu as a Paper component: a view of
// site-header.tsx (ADR 0034), not distributed. In code the rows come from `items`.
const COLOR = {
  light: {
    ink: 'var(--ui-text-primary)',
    muted: 'var(--ui-text-muted)',
    gap: 'var(--ui-bg-base)',
    focus: 'var(--ui-focus-ring-color)',
  },
  dark: {
    ink: 'var(--ui-dark-text-primary)',
    muted: 'var(--ui-dark-text-muted)',
    gap: 'var(--ui-dark-bg-base)',
    focus: 'var(--ui-dark-focus-ring-color)',
  },
};

const TITLE_LG = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-title-lg)',
  fontWeight: 'var(--ui-text-title-lg-weight)' as never,
  lineHeight: 'var(--ui-text-title-lg-leading)',
  letterSpacing: 'var(--ui-text-title-lg-tracking)',
};

export default function SiteHeaderMenuItem({
  label = 'Work',
  isCurrent = false,
  state = 'rest',
  scheme = 'light',
}: {
  label?: string;
  /** The page the reader is on. */
  isCurrent?: boolean;
  /** Paper only. In code this comes from the pointer and keyboard. */
  state?: 'rest' | 'hover' | 'focus';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
}) {
  const c = COLOR[scheme];

  return (
    <div
      layer-name="Site header menu item"
      style={{
        display: 'flex',
        alignItems: 'center',
        flexShrink: 0,
        boxSizing: 'border-box',
        width: '100%',
        minHeight: 44,
        borderRadius: 'var(--ui-radius-sm)',
        ...(state === 'focus' ? { boxShadow: '0 0 0 2px ' + c.gap + ', 0 0 0 4px ' + c.focus } : {}),
      }}
    >
      <span layer-name="Label" style={{ ...TITLE_LG, color: isCurrent || state === 'hover' ? c.ink : c.muted }}>
        {label}
      </span>
    </div>
  );
}
