// ChatComposer as a Paper component: a view of chat-composer.tsx (ADR 0034), not
// distributed. Code measures the text and goes from inline to stacked at its
// second line; here Layout says which.
const COLOR = {
  light: {
    field: 'var(--ui-bg-field)',
    fieldOff: 'var(--ui-bg-field-disabled)',
    drop: 'var(--ui-bg-accent-subtle)',
    edge: 'var(--ui-border-subtle)',
    edgeFocus: 'var(--ui-border-focus)',
    danger: 'var(--ui-intent-danger-fg)',
    ringGap: 'var(--ui-bg-base)',
    ring: 'var(--ui-focus-ring-color)',
    ink: 'var(--ui-text-primary)',
    placeholder: 'var(--ui-text-placeholder)',
    secondary: 'var(--ui-text-secondary)',
    disabled: 'var(--ui-text-disabled)',
    muted: 'var(--ui-text-muted)',
    send: 'var(--ui-bg-accent)',
    onSend: 'var(--ui-text-on-accent)',
    sendOff: 'var(--ui-bg-sunken)',
    stop: 'var(--ui-bg-inverse)',
    onStop: 'var(--ui-text-inverse)',
    buttonOff: 'var(--ui-bg-elevated)',
  },
  dark: {
    field: 'var(--ui-dark-bg-field)',
    fieldOff: 'var(--ui-dark-bg-field-disabled)',
    drop: 'var(--ui-dark-bg-accent-subtle)',
    edge: 'var(--ui-dark-border-subtle)',
    edgeFocus: 'var(--ui-dark-border-focus)',
    danger: 'var(--ui-dark-intent-danger-fg)',
    ringGap: 'var(--ui-dark-bg-base)',
    ring: 'var(--ui-dark-focus-ring-color)',
    ink: 'var(--ui-dark-text-primary)',
    placeholder: 'var(--ui-dark-text-placeholder)',
    secondary: 'var(--ui-dark-text-secondary)',
    disabled: 'var(--ui-dark-text-disabled)',
    muted: 'var(--ui-dark-text-muted)',
    send: 'var(--ui-dark-bg-accent)',
    onSend: 'var(--ui-dark-text-on-accent)',
    sendOff: 'var(--ui-dark-bg-sunken)',
    stop: 'var(--ui-dark-bg-inverse)',
    onStop: 'var(--ui-dark-text-inverse)',
    buttonOff: 'var(--ui-dark-bg-elevated)',
  },
};

const BODY_MD = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-body-md)',
  fontWeight: 'var(--ui-text-body-md-weight)' as never,
  lineHeight: 'var(--ui-text-body-md-leading)',
  letterSpacing: 'var(--ui-text-body-md-tracking)',
};
const CAPTION = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-caption)',
  fontWeight: 'var(--ui-text-caption-weight)' as never,
  lineHeight: 'var(--ui-text-caption-leading)',
  letterSpacing: 'var(--ui-text-caption-tracking)',
};

// Griddy ArrowUp.
const SEND =
  'm19.03 9.47-6.145-6.145a1.258 1.258 0 0 0-1.77 0L4.97 9.47l1.06 1.06 5.22-5.22V21h1.5V5.31l5.22 5.22 1.06-1.06Z';
// Griddy SquareRounded, filled.
const STOP =
  'M18.25 21H5.75A2.755 2.755 0 0 1 3 18.25V5.75A2.755 2.755 0 0 1 5.75 3h12.5A2.755 2.755 0 0 1 21 5.75v12.5A2.755 2.755 0 0 1 18.25 21Z';

export default function ChatComposer({
  value = '',
  placeholder = 'Ask for anything',
  layout = 'inline',
  isGenerating = false,
  isDisabled = false,
  errorText = '',
  disclaimer = '',
  isDropActive = false,
  dropLabel = 'Drop to attach',
  state = 'rest',
  scheme = 'light',
  startAction,
  endActions,
  attachments,
}: {
  /** The text typed. Empty shows the placeholder. */
  value?: string;
  placeholder?: string;
  /** Stacked puts the buttons under the text. In code it happens at the second line. */
  layout?: 'inline' | 'stacked';
  /** Turns the send button into stop. */
  isGenerating?: boolean;
  isDisabled?: boolean;
  /** Empty hides it. In code, leave it out. */
  errorText?: string;
  /** Centred, under the field. Empty hides it; in code, leave it out. */
  disclaimer?: string;
  /** While files are held over it. */
  isDropActive?: boolean;
  /** Replaces the placeholder while files are held over it. */
  dropLabel?: string;
  /** Paper only. In code this comes from the keyboard. */
  state?: 'rest' | 'focus';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
  /** An icon-only ghost Button, before the text. */
  startAction?: JSX.Element;
  /** Before the send button. */
  endActions?: JSX.Element[];
  /** Thumbnails, over the field. */
  attachments?: JSX.Element[];
}) {
  const c = COLOR[scheme];
  const isStacked = layout === 'stacked';
  const isFocused = state === 'focus' && !isDisabled;
  const isOff = isGenerating ? isDisabled : isDisabled || value.trim() === '';
  const isDropText = isDropActive && value === '';
  const edge = isDropActive || isFocused ? c.edgeFocus : errorText !== '' ? c.danger : c.edge;
  const ink = isDisabled ? c.disabled : value !== '' ? c.ink : isDropText ? c.secondary : c.placeholder;
  const button = isOff ? (isGenerating ? c.buttonOff : c.sendOff) : isGenerating ? c.stop : c.send;
  const glyph = isOff ? c.disabled : isGenerating ? c.onStop : c.onSend;

  const text = (
    <div
      layer-name="Text"
      style={{
        display: 'flex',
        alignItems: 'center',
        boxSizing: 'border-box',
        minWidth: 0,
        ...(isStacked
          ? { flexShrink: 0, width: '100%', paddingInline: 'var(--ui-space-sm)', paddingBlock: 'var(--ui-space-xs)' }
          : { flexGrow: 1, flexShrink: 1, flexBasis: 0, paddingLeft: startAction ? 0 : 'var(--ui-space-sm)' }),
      }}
    >
      <span
        layer-name="Value"
        style={{
          ...BODY_MD,
          display: 'block',
          width: '100%',
          minWidth: 0,
          // Code gives the field a whole number of pixels.
          minHeight: 22,
          whiteSpace: isStacked ? 'pre-wrap' : 'nowrap',
          overflow: 'hidden',
          ...(isDropText && !isDisabled ? { fontWeight: 'var(--ui-weight-medium)' as never } : {}),
          color: ink,
        }}
      >
        {value !== '' ? value : isDropText ? dropLabel : placeholder}
      </span>
    </div>
  );
  const actions = (
    <div layer-name="Actions" style={{ display: 'flex', flexShrink: 0, alignItems: 'center', gap: 'var(--ui-space-sm)' }}>
      {endActions}
      <div
        layer-name={isGenerating ? 'Stop' : 'Send'}
        style={{
          display: 'flex',
          flexShrink: 0,
          alignItems: 'center',
          justifyContent: 'center',
          boxSizing: 'border-box',
          width: 'var(--ui-control-md-height)',
          height: 'var(--ui-control-md-height)',
          borderRadius: 'var(--ui-radius-full)',
          backgroundColor: button,
        }}
      >
        <svg layer-name="Glyph" width="16" height="16" viewBox="0 0 24 24" fill={glyph}>
          <path d={isGenerating ? STOP : SEND} />
        </svg>
      </div>
    </div>
  );

  return (
    <div layer-name="Chat composer" style={{ display: 'flex', flexDirection: 'column', boxSizing: 'border-box', width: '100%', gap: 'var(--ui-space-sm)' }}>
      {attachments && (
        <div layer-name="Attachments" style={{ display: 'flex', alignItems: 'center', minWidth: 0, margin: -4, padding: 4, gap: 'var(--ui-space-xs)', overflow: 'hidden' }}>
          {attachments}
        </div>
      )}
      <div
        layer-name="Field"
        style={{
          display: 'flex',
          flexDirection: isStacked ? 'column' : 'row',
          alignItems: isStacked ? 'stretch' : 'center',
          boxSizing: 'border-box',
          width: '100%',
          gap: 'var(--ui-space-sm)',
          padding: 'var(--ui-space-md)',
          border: '1.5px solid ' + edge,
          borderRadius: isStacked ? 'var(--ui-radius-xl)' : 'var(--ui-radius-full)',
          backgroundColor: isDropActive ? c.drop : isDisabled ? c.fieldOff : c.field,
          ...(isFocused ? { boxShadow: '0 0 0 2px ' + c.ringGap + ', 0 0 0 4px ' + c.ring } : {}),
        }}
      >
        {!isStacked && startAction}
        {text}
        {!isStacked && actions}
        {isStacked && (
          <div layer-name="Row" style={{ display: 'flex', alignItems: 'center', gap: 'var(--ui-space-sm)' }}>
            {startAction}
            <div layer-name="Spacer" style={{ flexGrow: 1, flexBasis: 0 }} />
            {actions}
          </div>
        )}
      </div>
      {errorText !== '' && (
        <p layer-name="Error" style={{ ...CAPTION, margin: 0, paddingInline: 'var(--ui-space-lg)', color: c.danger }}>
          {errorText}
        </p>
      )}
      {disclaimer !== '' && (
        <p layer-name="Disclaimer" style={{ ...CAPTION, margin: 0, paddingTop: 'var(--ui-space-xs)', textAlign: 'center', color: c.muted }}>
          {disclaimer}
        </p>
      )}
    </div>
  );
}
