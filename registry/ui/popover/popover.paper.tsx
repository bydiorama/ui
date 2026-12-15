// Popover.Content, the panel that holds content, as a Paper component: a view of
// popover.tsx (ADR 0034), not distributed. Place it 8px from its trigger. The list
// panel is Popover list.
// The shadow is --ui-shadow-md, which Paper cannot hold as a token.
const COLOR = {
  light: {
    fill: 'var(--ui-bg-elevated)',
    edge: 'var(--ui-border-subtle)',
    title: 'var(--ui-text-primary)',
    description: 'var(--ui-text-secondary)',
    shadowFar: 'color-mix(in srgb, var(--ui-text-primary) 14%, transparent)',
    shadowNear: 'color-mix(in srgb, var(--ui-text-primary) 8%, transparent)',
  },
  dark: {
    fill: 'var(--ui-dark-bg-elevated)',
    edge: 'var(--ui-dark-border-subtle)',
    title: 'var(--ui-dark-text-primary)',
    description: 'var(--ui-dark-text-secondary)',
    shadowFar: 'color-mix(in srgb, var(--ui-dark-bg-base) 22.4%, transparent)',
    shadowNear: 'color-mix(in srgb, var(--ui-dark-bg-base) 12.8%, transparent)',
  },
};

const TITLE_SM = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-title-sm)',
  fontWeight: 'var(--ui-text-title-sm-weight)' as never,
  lineHeight: 'var(--ui-text-title-sm-leading)',
  letterSpacing: 'var(--ui-text-title-sm-tracking)',
};
const BODY_MD = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-body-md)',
  fontWeight: 'var(--ui-text-body-md-weight)' as never,
  lineHeight: 'var(--ui-text-body-md-leading)',
  letterSpacing: 'var(--ui-text-body-md-tracking)',
};

export default function Popover({
  title = 'Delete this section?',
  description = '',
  scheme = 'light',
  children = [],
}: {
  /** Empty hides it. */
  title?: string;
  description?: string;
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
  /** Anything under the title and the description. */
  children?: JSX.Element[];
}) {
  const c = COLOR[scheme];

  return (
    <div
      layer-name="Popover"
      style={{
        display: 'flex',
        flexDirection: 'column',
        boxSizing: 'border-box',
        width: 'fit-content',
        minWidth: 320,
        gap: 'var(--ui-space-lg)',
        padding: 'var(--ui-space-lg)',
        border: '1px solid ' + c.edge,
        borderRadius: 'var(--ui-radius-lg)',
        backgroundColor: c.fill,
        boxShadow: '0 1px 3px ' + c.shadowFar + ', 0 0.5px 1.5px ' + c.shadowNear,
      }}
    >
      {title && (
        <p layer-name="Title" style={{ ...TITLE_SM, margin: 0, paddingInline: 'var(--ui-space-sm)', paddingBlock: 'var(--ui-space-xs)', color: c.title }}>
          {title}
        </p>
      )}
      {description && (
        <p layer-name="Description" style={{ ...BODY_MD, margin: 0, paddingInline: 'var(--ui-space-sm)', paddingBlock: 'var(--ui-space-xs)', color: c.description }}>
          {description}
        </p>
      )}
      {children}
    </div>
  );
}
