// ChatWidget.Caption as a Paper component: a view of chat-widget.tsx (ADR 0034),
// not distributed.
const INK = { light: 'var(--ui-text-muted)', dark: 'var(--ui-dark-text-muted)' };

const CAPTION = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-caption)',
  fontWeight: 'var(--ui-text-caption-weight)' as never,
  lineHeight: 'var(--ui-text-caption-leading)',
  letterSpacing: 'var(--ui-text-caption-tracking)',
};

export default function ChatWidgetCaption({
  children = 'Grounded in brand palette · 2 sources',
  scheme = 'light',
}: {
  /** @label Text */
  children?: string;
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
}) {
  return (
    <p layer-name="Chat widget caption" style={{ ...CAPTION, boxSizing: 'border-box', width: '100%', margin: 0, paddingInline: 'var(--ui-space-md)', color: INK[scheme] }}>
      {children}
    </p>
  );
}
