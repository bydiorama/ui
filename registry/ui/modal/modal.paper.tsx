// Modal.Content with its title, description and footer, as a Paper component: a
// view of modal.tsx (ADR 0034), not distributed. The scrim is not part of it: on a
// screen, fill the frame behind with --ui-scrim.
// The shadow is --ui-shadow-md, which Paper cannot hold as a token.
const COLOR = {
  light: {
    fill: 'var(--ui-bg-surface)',
    edge: 'var(--ui-border-subtle)',
    title: 'var(--ui-text-primary)',
    description: 'var(--ui-text-secondary)',
    shadowFar: 'color-mix(in srgb, var(--ui-text-primary) 14%, transparent)',
    shadowNear: 'color-mix(in srgb, var(--ui-text-primary) 8%, transparent)',
  },
  dark: {
    fill: 'var(--ui-dark-bg-surface)',
    edge: 'var(--ui-dark-border-subtle)',
    title: 'var(--ui-dark-text-primary)',
    description: 'var(--ui-dark-text-secondary)',
    shadowFar: 'color-mix(in srgb, var(--ui-dark-bg-base) 22.4%, transparent)',
    shadowNear: 'color-mix(in srgb, var(--ui-dark-bg-base) 12.8%, transparent)',
  },
};

const WIDTH = { md: 'var(--ui-dialog-width-md)', lg: 'var(--ui-dialog-width-lg)' };

const BODY_LG = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-body-lg)',
  fontWeight: 'var(--ui-text-body-lg-weight)' as never,
  lineHeight: 'var(--ui-text-body-lg-leading)',
  letterSpacing: 'var(--ui-text-body-lg-tracking)',
};
const BODY_MD = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-body-md)',
  fontWeight: 'var(--ui-text-body-md-weight)' as never,
  lineHeight: 'var(--ui-text-body-md-leading)',
  letterSpacing: 'var(--ui-text-body-md-tracking)',
};

export default function Modal({
  title = 'Delete this section?',
  description = '',
  size = 'md',
  scheme = 'light',
  children = [],
  footer,
}: {
  title?: string;
  /** A line or two under the title. */
  description?: string;
  size?: 'md' | 'lg';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
  /** Fields or other content. */
  children?: JSX.Element[];
  /** Two buttons: the one that dismisses, then the one that commits. */
  footer?: JSX.Element[];
}) {
  const c = COLOR[scheme];

  return (
    <div
      layer-name="Modal"
      style={{
        display: 'flex',
        flexDirection: 'column',
        boxSizing: 'border-box',
        width: WIDTH[size],
        gap: 'var(--ui-space-2xl)',
        padding: 'var(--ui-space-lg)',
        border: '1px solid ' + c.edge,
        borderRadius: 'var(--ui-radius-lg)',
        backgroundColor: c.fill,
        boxShadow: '0 1px 3px ' + c.shadowFar + ', 0 0.5px 1.5px ' + c.shadowNear,
      }}
    >
      <p layer-name="Title" style={{ ...BODY_LG, fontWeight: 'var(--ui-weight-bold)' as never, margin: 0, paddingInline: 'var(--ui-space-sm)', paddingBlock: 'var(--ui-space-xs)', color: c.title }}>
        {title}
      </p>
      {description && (
        <p layer-name="Description" style={{ ...BODY_MD, margin: 0, paddingInline: 'var(--ui-space-sm)', color: c.description }}>
          {description}
        </p>
      )}
      {children}
      {footer && (
        <div layer-name="Footer" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--ui-space-md)' }}>
          {footer}
        </div>
      )}
    </div>
  );
}
