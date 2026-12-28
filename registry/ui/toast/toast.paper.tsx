// One toast as a Paper component: a view of toast.tsx (ADR 0034), not distributed.
// Its props are the options of `useToast().add`. Not drawn: the stack behind it.
// The shadow is --ui-shadow-lg, which Paper cannot hold as a token.
import Button from '../button/button.paper.tsx';

const COLOR = {
  light: {
    fill: 'var(--ui-bg-elevated)',
    edge: 'var(--ui-border-subtle)',
    title: 'var(--ui-text-primary)',
    muted: 'var(--ui-text-muted)',
    info: 'var(--ui-intent-info-fg)',
    success: 'var(--ui-intent-success-fg)',
    warning: 'var(--ui-intent-warning-fg)',
    danger: 'var(--ui-intent-danger-fg)',
    shadowFar: 'color-mix(in srgb, var(--ui-text-primary) 9%, transparent)',
    shadowNear: 'color-mix(in srgb, var(--ui-text-primary) 5%, transparent)',
  },
  dark: {
    fill: 'var(--ui-dark-bg-elevated)',
    edge: 'var(--ui-dark-border-subtle)',
    title: 'var(--ui-dark-text-primary)',
    muted: 'var(--ui-dark-text-muted)',
    info: 'var(--ui-dark-intent-info-fg)',
    success: 'var(--ui-dark-intent-success-fg)',
    warning: 'var(--ui-dark-intent-warning-fg)',
    danger: 'var(--ui-dark-intent-danger-fg)',
    shadowFar: 'color-mix(in srgb, var(--ui-dark-bg-base) 14.4%, transparent)',
    shadowNear: 'color-mix(in srgb, var(--ui-dark-bg-base) 8%, transparent)',
  },
};

const BODY_LG = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-body-lg)',
  fontWeight: 'var(--ui-text-body-lg-weight)' as never,
  lineHeight: 'var(--ui-text-body-lg-leading)',
  letterSpacing: 'var(--ui-text-body-lg-tracking)',
};
const BODY_SM = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-body-sm)',
  fontWeight: 'var(--ui-text-body-sm-weight)' as never,
  lineHeight: 'var(--ui-text-body-sm-leading)',
  letterSpacing: 'var(--ui-text-body-sm-tracking)',
};

// Griddy Close.
const CLOSE =
  'm20.28 4.78-1.06-1.06L12 10.94 4.78 3.72 3.72 4.78 10.94 12l-7.22 7.22 1.06 1.06L12 13.06l7.22 7.22 1.06-1.06L13.06 12l7.22-7.22Z';

// Griddy InfoCircle, CheckCircle, AlertTriangle and AlertCircle.
const GLYPH = {
  info: 'M12 22C6.485 22 2 17.515 2 12S6.485 2 12 2s10 4.485 10 10-4.485 10-10 10Zm0-18.5c-4.685 0-8.5 3.815-8.5 8.5 0 4.685 3.815 8.5 8.5 8.5 4.685 0 8.5-3.815 8.5-8.5 0-4.685-3.815-8.5-8.5-8.5Zm.75 12.5v-5.5h-1.5V16h1.5ZM13 8a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z',
  success: 'M2 12c0 5.515 4.485 10 10 10s10-4.485 10-10S17.515 2 12 2 2 6.485 2 12Zm1.5 0c0-4.685 3.815-8.5 8.5-8.5 4.685 0 8.5 3.815 8.5 8.5 0 4.685-3.815 8.5-8.5 8.5-4.685 0-8.5-3.815-8.5-8.5Zm6.115 3.175c.245.245.565.365.885.365.32 0 .64-.12.885-.365L17.28 9.28l-1.06-1.06-5.72 5.72-2.22-2.22-1.06 1.06 2.395 2.395Z',
  warning: 'M2.86 21c-.45 0-.855-.235-1.08-.625a1.23 1.23 0 0 1 0-1.25L10.915 3.14a1.25 1.25 0 0 1 2.17 0l9.14 15.99c.225.39.22.86 0 1.25-.225.39-.63.625-1.08.625L21.14 21H2.86Zm.435-1.5H20.71L12 4.26 3.29 19.5h.005Zm9.455-5V9h-1.5v5.5h1.5ZM13 17a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z',
  danger: 'M12 22C6.485 22 2 17.515 2 12S6.485 2 12 2s10 4.485 10 10-4.485 10-10 10Zm0-18.5c-4.685 0-8.5 3.815-8.5 8.5 0 4.685 3.815 8.5 8.5 8.5 4.685 0 8.5-3.815 8.5-8.5 0-4.685-3.815-8.5-8.5-8.5Zm.75 10V8h-1.5v5.5h1.5ZM13 16a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z',
};

export default function Toast({
  title = 'Changes saved',
  description = '',
  intent = 'none',
  action = '',
  scheme = 'light',
}: {
  title?: string;
  description?: string;
  /** None shows no icon. In code, leave intent out for none. */
  intent?: 'none' | 'info' | 'success' | 'warning' | 'danger' | 'loading';
  /** The button's label. In code, an object with the label and what it does. */
  action?: string;
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
}) {
  const c = COLOR[scheme];

  return (
    <div
      layer-name="Toast"
      style={{
        display: 'flex',
        alignItems: 'center',
        boxSizing: 'border-box',
        width: 'var(--ui-dialog-width-md)',
        gap: 'var(--ui-space-md)',
        padding: 'var(--ui-space-lg)',
        border: '1px solid ' + c.edge,
        borderRadius: 'var(--ui-radius-lg)',
        backgroundColor: c.fill,
        boxShadow: '0 8px 24px -4px ' + c.shadowFar + ', 0 2px 8px ' + c.shadowNear,
      }}
    >
      {intent !== 'none' && (
        <span
          layer-name="Icon"
          style={{ display: 'flex', flexShrink: 0, alignSelf: 'flex-start', alignItems: 'center', justifyContent: 'center', width: 16, height: 'calc(1.55 * var(--ui-text-body-lg))' }}
        >
          {intent === 'loading' ? (
            <svg layer-name="Spinner" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke={c.muted} strokeWidth="2">
              <circle cx="8" cy="8" r="7" opacity="0.3" />
              <path d="M12.95 3.05a7 7 0 0 1 0 9.9" />
            </svg>
          ) : (
            <svg layer-name="Glyph" width="16" height="16" viewBox="0 0 24 24" fill={c[intent]}>
              <path fillRule="evenodd" clipRule="evenodd" d={GLYPH[intent]} />
            </svg>
          )}
        </span>
      )}
      <div layer-name="Text" style={{ display: 'flex', flexDirection: 'column', flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, gap: 'var(--ui-space-xs)' }}>
        {title && (
          <p layer-name="Title" style={{ ...BODY_LG, margin: 0, color: c.title }}>
            {title}
          </p>
        )}
        {description && (
          <p layer-name="Description" style={{ ...BODY_SM, margin: 0, color: c.muted }}>
            {description}
          </p>
        )}
      </div>
      {action && (
        <Button variant="secondary" scheme={scheme}>
          {action}
        </Button>
      )}
      <div
        layer-name="Dismiss"
        style={{ display: 'flex', flexShrink: 0, alignItems: 'center', justifyContent: 'center', width: 24, height: 24, borderRadius: 'var(--ui-radius-sm)' }}
      >
        <svg layer-name="Close" width="16" height="16" viewBox="0 0 24 24" fill={c.muted}>
          <path d={CLOSE} />
        </svg>
      </div>
    </div>
  );
}
