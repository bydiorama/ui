// Card with its header, body and footer, as a Paper component: a view of card.tsx
// (ADR 0034), not distributed. Not drawn: a capped body that scrolls under its fade.
// The shadow is --ui-shadow-md, which Paper cannot hold as a token.
import Button from '../button/button.paper.tsx';

const COLOR = {
  light: {
    fill: 'var(--ui-bg-elevated)',
    edge: 'var(--ui-border-subtle)',
    title: 'var(--ui-text-primary)',
    subtitle: 'var(--ui-text-muted)',
    secondary: 'var(--ui-text-secondary)',
    shadowFar: 'color-mix(in srgb, var(--ui-text-primary) 14%, transparent)',
    shadowNear: 'color-mix(in srgb, var(--ui-text-primary) 8%, transparent)',
  },
  dark: {
    fill: 'var(--ui-dark-bg-elevated)',
    edge: 'var(--ui-dark-border-subtle)',
    title: 'var(--ui-dark-text-primary)',
    subtitle: 'var(--ui-dark-text-muted)',
    secondary: 'var(--ui-dark-text-secondary)',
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
const BODY_SM = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-body-sm)',
  fontWeight: 'var(--ui-text-body-sm-weight)' as never,
  lineHeight: 'var(--ui-text-body-sm-leading)',
  letterSpacing: 'var(--ui-text-body-sm-tracking)',
};

// Griddy ChevronDown.
const CHEVRON =
  'M12 16.54c-.32 0-.64-.12-.885-.365L3.97 9.03l1.06-1.06L12 14.94l6.97-6.97 1.06 1.06-7.145 7.145a1.245 1.245 0 0 1-.885.365Z';

export default function Card({
  title = 'Section options',
  subtitle = '',
  surface = 'raised',
  collapsible = false,
  isOpen = true,
  scheme = 'light',
  actions,
  children = [
    <p key="text" layer-name="Body text" style={{ ...BODY_SM, margin: 0, paddingInline: 'var(--ui-space-sm)', color: COLOR[scheme].secondary }}>
      What this section shows, and who can see it.
    </p>,
  ],
  footer,
}: {
  /** Empty hides the header. */
  title?: string;
  /** A line under the title. */
  subtitle?: string;
  /** Outlined has no shadow. */
  surface?: 'raised' | 'outlined';
  /** Adds the button that opens and closes the body. */
  collapsible?: boolean;
  /** Only with collapsible. */
  isOpen?: boolean;
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
  /** Buttons at the end of the header. */
  actions?: JSX.Element[];
  /** The body. */
  children?: JSX.Element[];
  /** Two buttons: the one that dismisses, then the one that commits. */
  footer?: JSX.Element[];
}) {
  const c = COLOR[scheme];

  return (
    <div
      layer-name="Card"
      style={{
        display: 'flex',
        flexDirection: 'column',
        boxSizing: 'border-box',
        width: '100%',
        gap: 'var(--ui-space-lg)',
        padding: 'var(--ui-space-lg)',
        border: '1px solid ' + c.edge,
        borderRadius: 'var(--ui-radius-lg)',
        backgroundColor: c.fill,
        ...(surface === 'raised' ? { boxShadow: '0 1px 3px ' + c.shadowFar + ', 0 0.5px 1.5px ' + c.shadowNear } : {}),
      }}
    >
      {title && (
        <div
          layer-name="Header"
          style={{ display: 'flex', alignItems: subtitle ? 'flex-start' : 'center', justifyContent: 'space-between', gap: 'var(--ui-space-sm)', paddingInline: 'var(--ui-space-sm)' }}
        >
          <div
            layer-name="Heading"
            style={{ display: 'flex', flexDirection: 'column', flexGrow: 1, flexShrink: 1, flexBasis: 0, boxSizing: 'border-box', minWidth: 0, gap: 'var(--ui-space-xs)', paddingTop: subtitle ? 'var(--ui-space-xs)' : 0 }}
          >
            <p layer-name="Title" style={{ ...TITLE_SM, margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: c.title }}>
              {title}
            </p>
            {subtitle && (
              <p layer-name="Subtitle" style={{ ...BODY_SM, margin: 0, color: c.subtitle }}>
                {subtitle}
              </p>
            )}
          </div>
          {(actions || collapsible) && (
            <div layer-name="Actions" style={{ display: 'flex', flexShrink: 0, alignItems: 'center', gap: 'var(--ui-space-sm)' }}>
              {actions}
              {collapsible && (
                <Button
                  variant="ghost"
                  isIconOnly
                  scheme={scheme}
                  icon={
                    <svg layer-name="Chevron" width="16" height="16" viewBox="0 0 24 24" fill={c.secondary}>
                      <path d={CHEVRON} transform={isOpen ? 'rotate(180 12 12)' : 'rotate(0 12 12)'} />
                    </svg>
                  }
                />
              )}
            </div>
          )}
        </div>
      )}
      {(isOpen || !collapsible) && (
        <div layer-name="Body" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--ui-space-lg)' }}>
          {children}
        </div>
      )}
      {footer && (
        <div layer-name="Footer" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--ui-space-md)', padding: 'var(--ui-space-sm)' }}>
          {footer}
        </div>
      )}
    </div>
  );
}
