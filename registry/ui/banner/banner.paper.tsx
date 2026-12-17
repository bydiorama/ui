// Banner as a Paper component: a view of banner.tsx (ADR 0034), not distributed.
// Not drawn: below 480px the code moves the action under the message.
const COLOR = {
  light: {
    neutral: 'var(--ui-bg-sunken)',
    onNeutral: 'var(--ui-text-muted)',
    info: 'var(--ui-intent-info-bg)',
    onInfo: 'var(--ui-intent-info-fg)',
    success: 'var(--ui-intent-success-bg)',
    onSuccess: 'var(--ui-intent-success-fg)',
    warning: 'var(--ui-intent-warning-bg)',
    onWarning: 'var(--ui-intent-warning-fg)',
    danger: 'var(--ui-intent-danger-bg)',
    onDanger: 'var(--ui-intent-danger-fg)',
  },
  dark: {
    neutral: 'var(--ui-dark-bg-sunken)',
    onNeutral: 'var(--ui-dark-text-muted)',
    info: 'var(--ui-dark-intent-info-bg)',
    onInfo: 'var(--ui-dark-intent-info-fg)',
    success: 'var(--ui-dark-intent-success-bg)',
    onSuccess: 'var(--ui-dark-intent-success-fg)',
    warning: 'var(--ui-dark-intent-warning-bg)',
    onWarning: 'var(--ui-dark-intent-warning-fg)',
    danger: 'var(--ui-dark-intent-danger-bg)',
    onDanger: 'var(--ui-dark-intent-danger-fg)',
  },
};

const BODY_SM = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-body-sm)',
  fontWeight: 'var(--ui-text-body-sm-weight)' as never,
  lineHeight: 'var(--ui-text-body-sm-leading)',
  letterSpacing: 'var(--ui-text-body-sm-tracking)',
};
const LABEL_MD = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-label-md)',
  fontWeight: 'var(--ui-text-label-md-weight)' as never,
  lineHeight: 'var(--ui-text-label-md-leading)',
  letterSpacing: 'var(--ui-text-label-md-tracking)',
};

// Griddy Close.
const CLOSE =
  'm20.28 4.78-1.06-1.06L12 10.94 4.78 3.72 3.72 4.78 10.94 12l-7.22 7.22 1.06 1.06L12 13.06l7.22 7.22 1.06-1.06L13.06 12l7.22-7.22Z';

export default function Banner({
  children = 'Your changes are saved, and everyone on the team can see them.',
  title = '',
  intent = 'neutral',
  dismissLabel = '',
  scheme = 'light',
  icon,
  action,
}: {
  /** @label Message */
  children?: string;
  /** A line above the message. */
  title?: string;
  intent?: 'neutral' | 'info' | 'success' | 'warning' | 'danger';
  /** Fill it in to show the close button. In code, pass onDismiss too. */
  dismissLabel?: string;
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
  /** 16px, in the banner's ink. */
  icon?: JSX.Element;
  /** A Banner action, with the same intent. */
  action?: JSX.Element;
}) {
  const c = COLOR[scheme];
  const look = {
    neutral: { fill: c.neutral, ink: c.onNeutral },
    info: { fill: c.info, ink: c.onInfo },
    success: { fill: c.success, ink: c.onSuccess },
    warning: { fill: c.warning, ink: c.onWarning },
    danger: { fill: c.danger, ink: c.onDanger },
  }[intent];
  const isRich = title !== '' || Boolean(action);
  // The code lays a rich banner out in columns, and an empty one keeps its gap.
  const empty = (action ? 0 : 1) + (dismissLabel ? 0 : 1);
  const end = !isRich || empty === 0 ? 'var(--ui-space-lg)' : empty === 1 ? 'calc(var(--ui-space-lg) + var(--ui-space-sm))' : 'calc(var(--ui-space-lg) + 2 * var(--ui-space-sm))';

  return (
    <div
      layer-name="Banner"
      style={{
        display: 'flex',
        alignItems: title ? 'flex-start' : 'center',
        boxSizing: 'border-box',
        width: '100%',
        gap: 'var(--ui-space-sm)',
        paddingTop: 'var(--ui-space-lg)',
        paddingBottom: 'var(--ui-space-lg)',
        paddingLeft: 'var(--ui-space-lg)',
        paddingRight: end,
        borderRadius: 'var(--ui-radius-md)',
        backgroundColor: look.fill,
      }}
    >
      {icon}
      <div layer-name="Text" style={{ display: 'flex', flexDirection: 'column', flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, gap: 'var(--ui-space-xs)' }}>
        {title && (
          <p layer-name="Title" style={{ ...LABEL_MD, margin: 0, color: look.ink }}>
            {title}
          </p>
        )}
        <p layer-name="Message" style={{ ...BODY_SM, margin: 0, color: look.ink }}>
          {children}
        </p>
      </div>
      {action && (
        <div layer-name="Action" style={{ display: 'flex', flexShrink: 0, alignSelf: 'center' }}>
          {action}
        </div>
      )}
      {dismissLabel && (
        <div
          layer-name="Dismiss"
          style={{
            display: 'flex',
            flexShrink: 0,
            alignSelf: 'center',
            alignItems: 'center',
            justifyContent: 'center',
            width: 24,
            height: 24,
            borderRadius: 'var(--ui-radius-sm)',
          }}
        >
          <svg layer-name="Close" width="16" height="16" viewBox="0 0 24 24" fill={look.ink}>
            <path d={CLOSE} />
          </svg>
        </div>
      )}
    </div>
  );
}
