// ChatWidget.Body as a Paper component: a view of chat-widget.tsx (ADR 0034), not
// distributed. Code sets the text style on the body; here each paragraph has its own.
const COLOR = {
  light: {
    ink: 'var(--ui-text-primary)',
    ground: 'var(--ui-bg-elevated)',
    focus: 'var(--ui-border-focus)',
  },
  dark: {
    ink: 'var(--ui-dark-text-primary)',
    ground: 'var(--ui-dark-bg-elevated)',
    focus: 'var(--ui-dark-border-focus)',
  },
};

const BODY_MD = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-body-md)',
  fontWeight: 'var(--ui-text-body-md-weight)' as never,
  lineHeight: 'var(--ui-text-body-md-leading)',
  letterSpacing: 'var(--ui-text-body-md-tracking)',
};

// fade-ramp.ts's two curves, as percentages, at every sixteenth of the depth.
const RAMP = {
  light: [0, 0.7, 2.1, 4.5, 8.2, 13.8, 21.3, 30.6, 41.5, 53.1, 64.4, 74.8, 83.4, 90.1, 94.9, 98.1, 100],
  dark: [0, 1, 2.8, 6, 10.8, 17.7, 26.7, 37.3, 48.8, 60.4, 71, 80.1, 87.3, 92.6, 96.3, 98.6, 100],
};

export default function ChatWidgetBody({
  state = 'rest',
  scheme = 'light',
  children = [
    <p key="text" layer-name="Paragraph" style={{ ...BODY_MD, margin: 0, color: COLOR[scheme].ink }}>
      A grid is a working method. It decides the things that should not be decided twice, and leaves the rest open.
    </p>,
  ],
}: {
  /** Paper only. Long is a body over 320px: it stops there, scrolls and fades out. Focus is the same body, reached by keyboard. */
  state?: 'rest' | 'long' | 'focus';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
  /** Paragraphs, or any layers. */
  children?: JSX.Element[];
}) {
  const c = COLOR[scheme];
  const stops = RAMP[scheme].map((percent, i) => 'color-mix(in srgb, ' + c.ground + ' ' + percent + '%, transparent) ' + i * 6.25 + '%');

  return (
    <div layer-name="Chat widget body" style={{ position: 'relative', flexShrink: 0, width: '100%' }}>
      <div
        layer-name="Scroller"
        style={{
          display: 'flex',
          flexDirection: 'column',
          boxSizing: 'border-box',
          width: '100%',
          maxHeight: 320,
          gap: 'var(--ui-space-md)',
          paddingInline: 'var(--ui-space-md)',
          overflow: 'hidden',
          ...(state === 'focus' ? { outline: '2px solid ' + c.focus, outlineOffset: '2px' } : {}),
        }}
      >
        {children}
      </div>
      {state !== 'rest' && (
        <div
          layer-name="Fade"
          style={{
            position: 'absolute',
            right: 0,
            bottom: 0,
            left: 0,
            height: 'var(--ui-space-3xl)',
            borderBottomLeftRadius: 'var(--ui-radius-md)',
            borderBottomRightRadius: 'var(--ui-radius-md)',
            backgroundImage: 'linear-gradient(to bottom, ' + stops.join(', ') + ')',
          }}
        />
      )}
    </div>
  );
}
