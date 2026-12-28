// One picture of ChatQuestionnaire's tiles as a Paper component: a view of
// chat-questionnaire.tsx (ADR 0034), not distributed. Four fill a row.
const COLOR = {
  light: {
    accent: 'var(--ui-bg-accent)',
    onAccent: 'var(--ui-text-on-accent)',
    focus: 'var(--ui-border-focus)',
    primary: 'var(--ui-text-primary)',
    muted: 'var(--ui-text-muted)',
  },
  dark: {
    accent: 'var(--ui-dark-bg-accent)',
    onAccent: 'var(--ui-dark-text-on-accent)',
    focus: 'var(--ui-dark-border-focus)',
    primary: 'var(--ui-dark-text-primary)',
    muted: 'var(--ui-dark-text-muted)',
  },
};

// A stand-in picture, so an instance with no props shows what it is.
const PICTURE =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><rect width="96" height="96" fill="lightsteelblue"/><circle cx="68" cy="30" r="9" fill="white"/><path d="M0 96V70l28-26 24 24 14-12 30 28v12Z" fill="slategray"/></svg>',
  );

// Griddy Check.
const CHECK =
  'M8.75 18.29c-.32 0-.64-.12-.885-.365l-4.645-4.65 1.06-1.06 4.47 4.47 10.97-10.97 1.06 1.06L9.635 17.92a1.245 1.245 0 0 1-.885.365v.005Z';

export default function QuestionnaireTile({
  label = 'Minimal',
  src = PICTURE,
  isSelected = false,
  state = 'rest',
  scheme = 'light',
}: {
  label?: string;
  /** @control image */
  src?: string;
  /** In code the questionnaire's value decides it. */
  isSelected?: boolean;
  /** Paper only. In code this comes from the keyboard. */
  state?: 'rest' | 'focus';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
}) {
  const c = COLOR[scheme];
  const ring = state === 'focus' ? c.focus : isSelected ? c.primary : '';

  return (
    <button
      layer-name="Questionnaire tile"
      style={{
        display: 'flex',
        flexDirection: 'column',
        flexShrink: 0,
        boxSizing: 'border-box',
        width: 'calc(25% - var(--ui-space-sm) * 0.75)',
        gap: 'var(--ui-space-xs)',
        padding: 0,
        border: 'none',
        backgroundColor: 'transparent',
      }}
    >
      <span
        layer-name="Tile"
        style={{
          position: 'relative',
          display: 'block',
          width: '100%',
          borderRadius: 'var(--ui-radius-md)',
          ...(ring ? { outline: '2px solid ' + ring, outlineOffset: '2px' } : {}),
        }}
      >
        <span
          layer-name="Frame"
          style={{ display: 'block', width: '100%', aspectRatio: '1 / 1', overflow: 'clip', borderRadius: 'var(--ui-radius-md)', backgroundColor: 'var(--ui-bg-media-floor)' }}
        >
          <img layer-name="Picture" src={src} alt="" style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover' }} />
        </span>
        {isSelected && (
          <span
            layer-name="Check badge"
            style={{
              position: 'absolute',
              top: 'var(--ui-space-xs)',
              right: 'var(--ui-space-xs)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 20,
              height: 20,
              borderRadius: 'var(--ui-radius-full)',
              backgroundColor: c.accent,
            }}
          >
            <svg layer-name="Check" width="12" height="12" viewBox="0 0 24 24" fill={c.onAccent}>
              <path d={CHECK} />
            </svg>
          </span>
        )}
      </span>
      <span
        layer-name="Label"
        style={{
          fontFamily: 'var(--ui-font-body)',
          fontSize: 'var(--ui-text-caption)',
          fontWeight: 'var(--ui-text-caption-weight)' as never,
          lineHeight: 'var(--ui-text-caption-leading)',
          letterSpacing: 'var(--ui-text-caption-tracking)',
          textAlign: 'left',
          color: isSelected ? c.primary : c.muted,
        }}
      >
        {label}
      </span>
    </button>
  );
}
