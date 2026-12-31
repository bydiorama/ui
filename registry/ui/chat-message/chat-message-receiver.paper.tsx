// ChatMessage.Receiver as a Paper component: a view of chat-message.tsx (ADR
// 0034), not distributed. Code sets the text style on the body; here each paragraph
// has its own, so size is on those layers.
import Button from '../button/button.paper.tsx';

const COLOR = {
  light: {
    ink: 'var(--ui-text-primary)',
    muted: 'var(--ui-text-muted)',
    danger: 'var(--ui-intent-danger-bg)',
    onDanger: 'var(--ui-text-on-danger-subtle)',
  },
  dark: {
    ink: 'var(--ui-dark-text-primary)',
    muted: 'var(--ui-dark-text-muted)',
    danger: 'var(--ui-dark-intent-danger-bg)',
    onDanger: 'var(--ui-dark-text-on-danger-subtle)',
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

export default function ChatMessageReceiver({
  size = 'md',
  isStreaming = false,
  meta = '',
  isActionsVisible = false,
  errorText = '',
  retryLabel = '',
  state = 'rest',
  scheme = 'light',
  children = [
    <p key="text" layer-name="Paragraph" style={{ ...(size === 'sm' ? BODY_SM : BODY_MD), margin: 0, color: COLOR[scheme].ink }}>
      Here is a first draft. It opens with the result, then says what changes for each team.
    </p>,
  ],
  actions,
}: {
  /** Small is for a narrow panel. It sets the starting text only. */
  size?: 'md' | 'sm';
  /** While the answer arrives. Hides the actions. */
  isStreaming?: boolean;
  /** Small text at the end of the actions, as in a time. */
  meta?: string;
  /** Keeps the actions on. Otherwise they show on hover. */
  isActionsVisible?: boolean;
  /** Empty hides it. In code, leave it out. */
  errorText?: string;
  /** The button beside the error. Empty hides it; in code, leave it out. */
  retryLabel?: string;
  /** Paper only. In code this comes from the pointer and keyboard. */
  state?: 'rest' | 'hover';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
  /** Paragraphs, and any chat component. */
  children?: JSX.Element[];
  /** Icon-only ghost Buttons. */
  actions?: JSX.Element[];
}) {
  const c = COLOR[scheme];

  return (
    <div layer-name="Received message" style={{ display: 'flex', flexDirection: 'column', boxSizing: 'border-box', width: '100%', gap: 'var(--ui-space-md)' }}>
      <div layer-name="Body" style={{ display: 'flex', flexDirection: 'column', minWidth: 0, gap: 'var(--ui-space-lg)' }}>
        {children}
      </div>
      {errorText !== '' && (
        <div
          layer-name="Error"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--ui-space-md)',
            paddingInline: 'var(--ui-space-md)',
            paddingBlock: 'var(--ui-space-sm)',
            borderRadius: 'var(--ui-radius-md)',
            backgroundColor: c.danger,
          }}
        >
          <p layer-name="Error text" style={{ ...BODY_SM, flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, margin: 0, color: c.onDanger }}>
            {errorText}
          </p>
          {retryLabel !== '' && (
            <Button variant="danger" size="sm" scheme={scheme}>
              {retryLabel}
            </Button>
          )}
        </div>
      )}
      {!isStreaming && (actions || meta !== '') && (
        <div layer-name="Actions" style={{ display: 'flex', alignItems: 'center', gap: 'var(--ui-space-xs)', opacity: isActionsVisible || state === 'hover' ? 1 : 0 }}>
          {actions}
          <div layer-name="Spacer" style={{ flexGrow: 1, flexBasis: 0 }} />
          {meta !== '' && (
            <p layer-name="Meta" style={{ ...CAPTION, margin: 0, color: c.muted }}>
              {meta}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
