// ChatSources.Citation as a Paper component: a view of chat-sources.tsx (ADR 0034),
// not distributed. In code it sits in a sentence, 2px after the word before it.
const COLOR = {
  light: {
    fill: 'var(--ui-bg-elevated)',
    ink: 'var(--ui-text-muted)',
    open: 'var(--ui-bg-accent-subtle)',
    pressed: 'var(--ui-bg-accent-subtle-hover)',
    link: 'var(--ui-text-link)',
    linkPressed: 'var(--ui-text-link-hover)',
    disabled: 'var(--ui-text-disabled)',
    focus: 'var(--ui-border-focus)',
  },
  dark: {
    fill: 'var(--ui-dark-bg-elevated)',
    ink: 'var(--ui-dark-text-muted)',
    open: 'var(--ui-dark-bg-accent-subtle)',
    pressed: 'var(--ui-dark-bg-accent-subtle-hover)',
    link: 'var(--ui-dark-text-link)',
    linkPressed: 'var(--ui-dark-text-link-hover)',
    disabled: 'var(--ui-dark-text-disabled)',
    focus: 'var(--ui-dark-border-focus)',
  },
};

const CAPTION = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-caption)',
  fontWeight: 'var(--ui-text-caption-weight)' as never,
  lineHeight: 'var(--ui-text-caption-leading)',
  letterSpacing: 'var(--ui-text-caption-tracking)',
};

export default function Citation({
  children = '1',
  isStreaming = false,
  state = 'rest',
  scheme = 'light',
}: {
  /**
   * The source's number, or a few, as in 1, 3. In code it comes from the source ids.
   * @label Number
   */
  children?: string;
  /** Off while the answer arrives. In code the provider says so. */
  isStreaming?: boolean;
  /** Paper only. Open is with its preview shown, which focus does too. In code this comes from the pointer and keyboard. */
  state?: 'rest' | 'hover' | 'pressed' | 'focus' | 'open';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
}) {
  const c = COLOR[scheme];
  const isOpen = !isStreaming && (state === 'hover' || state === 'open' || state === 'focus');
  const isPressed = !isStreaming && state === 'pressed';

  return (
    <span
      layer-name="Citation"
      style={{
        ...CAPTION,
        display: 'flex',
        flexShrink: 0,
        alignItems: 'center',
        justifyContent: 'center',
        boxSizing: 'border-box',
        width: 'fit-content',
        minWidth: 16,
        height: 16,
        paddingInline: 'var(--ui-space-xs)',
        borderRadius: 'var(--ui-radius-full)',
        whiteSpace: 'nowrap',
        fontVariantNumeric: 'tabular-nums',
        backgroundColor: isPressed ? c.pressed : isOpen ? c.open : c.fill,
        color: isStreaming ? c.disabled : isPressed ? c.linkPressed : isOpen ? c.link : c.ink,
        ...(!isStreaming && state === 'focus' ? { outline: '2px solid ' + c.focus, outlineOffset: '2px' } : {}),
      }}
    >
      {children}
    </span>
  );
}
