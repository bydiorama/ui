// ChatMessage.Sender as a Paper component: a view of chat-message.tsx (ADR 0034),
// not distributed.
import Button from '../button/button.paper.tsx';

const COLOR = {
  light: {
    bubble: 'var(--ui-bg-elevated)',
    ink: 'var(--ui-text-primary)',
    muted: 'var(--ui-text-muted)',
    danger: 'var(--ui-intent-danger-fg)',
  },
  dark: {
    bubble: 'var(--ui-dark-bg-elevated)',
    ink: 'var(--ui-dark-text-primary)',
    muted: 'var(--ui-dark-text-muted)',
    danger: 'var(--ui-dark-intent-danger-fg)',
  },
};

const BODY_MD = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-body-md)',
  fontWeight: 'var(--ui-text-body-md-weight)' as never,
  lineHeight: 'var(--ui-text-body-md-leading)',
  letterSpacing: 'var(--ui-text-body-md-tracking)',
};
const BODY_SM = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-body-sm)',
  fontWeight: 'var(--ui-text-body-sm-weight)' as never,
  lineHeight: 'var(--ui-text-body-sm-leading)',
  letterSpacing: 'var(--ui-text-body-sm-tracking)',
};
const CAPTION = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-caption)',
  fontWeight: 'var(--ui-text-caption-weight)' as never,
  lineHeight: 'var(--ui-text-caption-leading)',
  letterSpacing: 'var(--ui-text-caption-tracking)',
};

export default function ChatMessageSender({
  children = 'Turn the launch notes into a post for the team.',
  size = 'md',
  status = 'sent',
  statusText = '',
  retryLabel = '',
  scheme = 'light',
  attachments,
}: {
  /** @label Text */
  children?: string;
  /** Small is for a narrow panel. */
  size?: 'md' | 'sm';
  status?: 'sent' | 'sending' | 'queued' | 'failed';
  /** The line under the bubble. Not on a sent message. */
  statusText?: string;
  /** The button beside the status, as in try again. Empty hides it; in code, leave it out. */
  retryLabel?: string;
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
  /** Thumbnails, over the text. */
  attachments?: JSX.Element[];
}) {
  const c = COLOR[scheme];
  const isSmall = size === 'sm';

  return (
    <div
      layer-name="Sent message"
      style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', boxSizing: 'border-box', width: '100%', gap: 'var(--ui-space-xs)' }}
    >
      <div
        layer-name="Bubble"
        style={{
          display: 'flex',
          flexDirection: 'column',
          boxSizing: 'border-box',
          maxWidth: '75%',
          gap: 'var(--ui-space-sm)',
          paddingInline: isSmall ? 'var(--ui-space-md)' : 'var(--ui-space-lg)',
          paddingBlock: isSmall ? 'var(--ui-space-sm)' : 'var(--ui-space-md)',
          borderRadius: 'var(--ui-radius-lg)',
          backgroundColor: c.bubble,
        }}
      >
        {attachments && (
          <div layer-name="Attachments" style={{ display: 'flex', alignItems: 'center', minWidth: 0, gap: 'var(--ui-space-xs)' }}>
            {attachments}
          </div>
        )}
        <p layer-name="Text" style={{ ...(isSmall ? BODY_SM : BODY_MD), minWidth: 0, margin: 0, lineHeight: 'var(--ui-leading-normal)', color: c.ink }}>
          {children}
        </p>
      </div>
      {status !== 'sent' && statusText !== '' && (
        <div layer-name="Status" style={{ display: 'flex', alignItems: 'center', gap: 'var(--ui-space-xs)' }}>
          <p layer-name="Status text" style={{ ...CAPTION, margin: 0, color: status === 'failed' ? c.danger : c.muted }}>
            {statusText}
          </p>
          {retryLabel !== '' && (
            <Button variant="ghost" size="sm" scheme={scheme}>
              {retryLabel}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
