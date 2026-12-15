// Drawer.Content with its handle and its parts, as a Paper component: a view of
// drawer.tsx (ADR 0034), not distributed. Neither the scrim nor the place is part
// of it: on a screen, fill a frame with --ui-scrim, inset it by --ui-space-xs, and
// set the drawer at its bottom. Give the instance a height to draw a snap point.
// The shadow is --ui-shadow-md, which Paper cannot hold as a token.
const COLOR = {
  light: {
    fill: 'var(--ui-bg-base)',
    edge: 'var(--ui-border-subtle)',
    title: 'var(--ui-text-primary)',
    handle: 'var(--ui-bg-sunken)',
    gap: 'var(--ui-bg-base)',
    focus: 'var(--ui-focus-ring-color)',
    shadowFar: 'color-mix(in srgb, var(--ui-text-primary) 14%, transparent)',
    shadowNear: 'color-mix(in srgb, var(--ui-text-primary) 8%, transparent)',
  },
  dark: {
    fill: 'var(--ui-dark-bg-base)',
    edge: 'var(--ui-dark-border-subtle)',
    title: 'var(--ui-dark-text-primary)',
    handle: 'var(--ui-dark-bg-sunken)',
    gap: 'var(--ui-dark-bg-base)',
    focus: 'var(--ui-dark-focus-ring-color)',
    shadowFar: 'color-mix(in srgb, var(--ui-dark-bg-base) 22.4%, transparent)',
    shadowNear: 'color-mix(in srgb, var(--ui-dark-bg-base) 12.8%, transparent)',
  },
};

const BODY_LG = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-body-lg)',
  fontWeight: 'var(--ui-text-body-lg-weight)' as never,
  lineHeight: 'var(--ui-text-body-lg-leading)',
  letterSpacing: 'var(--ui-text-body-lg-tracking)',
};

export default function Drawer({
  title = 'Complete profile',
  state = 'rest',
  scheme = 'light',
  header,
  children = [],
  footer,
}: {
  /** One line, at the top of the body. */
  title?: string;
  /** Paper only. Focus is on the handle, which a drawer opens with. */
  state?: 'rest' | 'focus';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
  /** Chrome controls in a 48px band: one group at each end. */
  header?: JSX.Element[];
  /** Fields or other content. */
  children?: JSX.Element[];
  /** Full-width buttons, the one that commits first. */
  footer?: JSX.Element[];
}) {
  const c = COLOR[scheme];

  return (
    <div
      layer-name="Drawer"
      style={{
        display: 'flex',
        flexDirection: 'column',
        boxSizing: 'border-box',
        width: '100%',
        overflow: 'clip',
        border: '1px solid ' + c.edge,
        borderRadius: 'var(--ui-radius-lg)',
        backgroundColor: c.fill,
        boxShadow: '0 1px 3px ' + c.shadowFar + ', 0 0.5px 1.5px ' + c.shadowNear,
      }}
    >
      <div
        layer-name="Handle"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          paddingTop: 'var(--ui-space-sm)',
          paddingBottom: 'var(--ui-space-lg)',
          ...(state === 'focus' ? { boxShadow: '0 0 0 2px ' + c.gap + ', 0 0 0 4px ' + c.focus } : {}),
        }}
      >
        <div layer-name="Handle bar" style={{ width: '30%', height: 'var(--ui-space-sm)', borderRadius: 'var(--ui-radius-full)', backgroundColor: c.handle }} />
      </div>
      {header && (
        <div layer-name="Header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0, boxSizing: 'border-box', height: 48, gap: 'var(--ui-space-sm)', padding: 'var(--ui-space-sm)' }}>
          {header}
        </div>
      )}
      <div layer-name="Body" style={{ display: 'flex', flexDirection: 'column', minHeight: 0, gap: 'var(--ui-space-sm)', padding: 'var(--ui-space-lg)', overflow: 'hidden' }}>
        {title && (
          <p layer-name="Title" style={{ ...BODY_LG, margin: 0, flexShrink: 0, color: c.title, display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: 1, overflow: 'hidden' }}>
            {title}
          </p>
        )}
        {children}
      </div>
      {footer && (
        <div layer-name="Footer" style={{ display: 'flex', flexDirection: 'column', flexShrink: 0, gap: 'var(--ui-space-sm)', padding: 'var(--ui-space-lg)' }}>
          {footer}
        </div>
      )}
    </div>
  );
}
