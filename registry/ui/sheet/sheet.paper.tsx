// Sheet.Content with its parts, as a Paper component: a view of sheet.tsx
// (ADR 0034), not distributed. It fills the height of the frame it is in. Neither
// the scrim nor the place is part of it: on a screen, fill the frame behind with
// --ui-scrim and set the sheet against its edge. On a phone code caps it at 80% of
// the window, so set the instance's width to that.
// The shadow is --ui-shadow-md, which Paper cannot hold as a token.
const COLOR = {
  light: {
    fill: 'var(--ui-bg-base)',
    edge: 'var(--ui-border-subtle)',
    title: 'var(--ui-text-primary)',
    shadowFar: 'color-mix(in srgb, var(--ui-text-primary) 14%, transparent)',
    shadowNear: 'color-mix(in srgb, var(--ui-text-primary) 8%, transparent)',
  },
  dark: {
    fill: 'var(--ui-dark-bg-base)',
    edge: 'var(--ui-dark-border-subtle)',
    title: 'var(--ui-dark-text-primary)',
    shadowFar: 'color-mix(in srgb, var(--ui-dark-bg-base) 22.4%, transparent)',
    shadowNear: 'color-mix(in srgb, var(--ui-dark-bg-base) 12.8%, transparent)',
  },
};

const WIDTH = { sm: 'var(--ui-nav-width)', md: 'var(--ui-dialog-width-md)', lg: 'var(--ui-dialog-width-lg)' };
// Only the two inner corners are round, and a sheet from the top has none.
const CORNERS = {
  left: { borderTopRightRadius: 'var(--ui-radius-lg)', borderBottomRightRadius: 'var(--ui-radius-lg)' },
  right: { borderTopLeftRadius: 'var(--ui-radius-lg)', borderBottomLeftRadius: 'var(--ui-radius-lg)' },
  top: {},
};

const BODY_LG = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-body-lg)',
  fontWeight: 'var(--ui-text-body-lg-weight)' as never,
  lineHeight: 'var(--ui-text-body-lg-leading)',
  letterSpacing: 'var(--ui-text-body-lg-tracking)',
};

export default function Sheet({
  title = 'Filters',
  side = 'left',
  size = 'sm',
  state = 'rest',
  scheme = 'light',
  header,
  children = [],
  footer,
  content,
}: {
  /** One line, at the top of the body. */
  title?: string;
  /** Top fills the whole screen. */
  side?: 'left' | 'right' | 'top';
  /** Small is the navigation's width. Use medium for a form or a record. */
  size?: 'sm' | 'md' | 'lg';
  /** Paper only. Where a body longer than the sheet is scrolled to: a line marks each edge it runs under. */
  state?: 'rest' | 'scroll-start' | 'scroll-middle' | 'scroll-end';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
  /** Chrome controls in a 48px band: one group at each end. */
  header?: JSX.Element[];
  /** Fields or other content. */
  children?: JSX.Element[];
  /** Full-width buttons, the one that commits first. */
  footer?: JSX.Element[];
  /** Fills the sheet edge to edge, in place of the body: a Sidebar. */
  content?: JSX.Element[];
}) {
  const c = COLOR[scheme];
  const isUnderHeader = state === 'scroll-middle' || state === 'scroll-end';
  const isUnderFooter = state === 'scroll-middle' || state === 'scroll-start';

  return (
    <div
      layer-name="Sheet"
      style={{
        display: 'flex',
        flexDirection: 'column',
        flexShrink: 0,
        boxSizing: 'border-box',
        width: side === 'top' ? '100%' : WIDTH[size],
        height: '100%',
        overflow: 'clip',
        ...CORNERS[side],
        backgroundColor: c.fill,
        boxShadow: '0 1px 3px ' + c.shadowFar + ', 0 0.5px 1.5px ' + c.shadowNear,
      }}
    >
      {header && (
        <div
          layer-name="Header"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexShrink: 0,
            boxSizing: 'border-box',
            height: 48,
            gap: 'var(--ui-space-sm)',
            padding: 'var(--ui-space-sm)',
            ...(isUnderHeader ? { boxShadow: 'inset 0 -1px 0 ' + c.edge } : {}),
          }}
        >
          {header}
        </div>
      )}
      {content}
      {!content && (
        <div layer-name="Body" style={{ display: 'flex', flexDirection: 'column', flexGrow: 1, flexBasis: 0, minHeight: 0, gap: 'var(--ui-space-sm)', padding: 'var(--ui-space-lg)', overflow: 'hidden' }}>
          {title && (
            <p layer-name="Title" style={{ ...BODY_LG, margin: 0, flexShrink: 0, color: c.title, display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: 1, overflow: 'hidden' }}>
              {title}
            </p>
          )}
          {children}
        </div>
      )}
      {footer && (
        <div
          layer-name="Footer"
          style={{
            display: 'flex',
            flexDirection: 'column',
            flexShrink: 0,
            gap: 'var(--ui-space-sm)',
            padding: 'var(--ui-space-lg)',
            ...(isUnderFooter ? { boxShadow: 'inset 0 1px 0 ' + c.edge } : {}),
          }}
        >
          {footer}
        </div>
      )}
    </div>
  );
}
