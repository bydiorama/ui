// Tooltip.Content as a Paper component: a view of tooltip.tsx (ADR 0034), not distributed.
// Place it 8px from its trigger. The shadow is --ui-shadow-sm, which Paper cannot hold as a token.
const COLOR = {
  light: {
    fill: 'var(--ui-bg-emphasis)',
    ink: 'var(--ui-text-on-emphasis)',
    shadow: 'color-mix(in srgb, var(--ui-text-primary) 16%, transparent)',
  },
  dark: {
    fill: 'var(--ui-dark-bg-emphasis)',
    ink: 'var(--ui-dark-text-on-emphasis)',
    shadow: 'color-mix(in srgb, var(--ui-dark-bg-base) 25.6%, transparent)',
  },
};

const CAPTION = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-caption)',
  fontWeight: 'var(--ui-text-caption-weight)' as never,
  lineHeight: 'var(--ui-text-caption-leading)',
  letterSpacing: 'var(--ui-text-caption-tracking)',
};

export default function Tooltip({
  children = 'Copy link',
  scheme = 'light',
}: {
  /** @label Text */
  children?: string;
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
}) {
  const c = COLOR[scheme];

  return (
    <div
      layer-name="Tooltip"
      style={{
        display: 'flex',
        alignItems: 'center',
        boxSizing: 'border-box',
        width: 'fit-content',
        minHeight: 24,
        paddingInline: 'var(--ui-space-sm)',
        paddingBlock: 'var(--ui-space-xs)',
        borderRadius: 'var(--ui-radius-md)',
        backgroundColor: c.fill,
        boxShadow: '0 0.5px 1.5px ' + c.shadow,
      }}
    >
      <span layer-name="Text" style={{ ...CAPTION, maxWidth: 256, color: c.ink }}>
        {children}
      </span>
    </div>
  );
}
