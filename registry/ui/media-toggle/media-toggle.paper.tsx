// MediaToggle as a Paper component: a view of media-toggle.tsx (ADR 0034), not
// distributed. Its disc and symbol are the same in both schemes, as the picture
// under it is; only the focus ring follows the page.
const RING = {
  light: { gap: 'var(--ui-bg-base)', ring: 'var(--ui-focus-ring-color)' },
  dark: { gap: 'var(--ui-dark-bg-base)', ring: 'var(--ui-dark-focus-ring-color)' },
};

const SIZE = { md: 'var(--ui-control-md-height)', lg: 'var(--ui-control-lg-height)' };

// Griddy Play and Pause, filled.
const PLAY =
  'm19.875 10.915-12-6.925a1.242 1.242 0 0 0-1.25 0A1.24 1.24 0 0 0 6 5.075V18.93a1.251 1.251 0 0 0 1.875 1.085l12-6.93c.39-.225.625-.63.625-1.085 0-.455-.235-.855-.625-1.085Z';
const PAUSE =
  'M9.25 4.5C9.94036 4.5 10.5 5.05964 10.5 5.75V18.25C10.5 18.9404 9.94036 19.5 9.25 19.5H6.75C6.05964 19.5 5.5 18.9404 5.5 18.25V5.75C5.5 5.05964 6.05964 4.5 6.75 4.5H9.25ZM17.25 4.5C17.9404 4.5 18.5 5.05964 18.5 5.75V18.25C18.5 18.9404 17.9404 19.5 17.25 19.5H14.75C14.0596 19.5 13.5 18.9404 13.5 18.25V5.75C13.5 5.05964 14.0596 4.5 14.75 4.5H17.25Z';

export default function MediaToggle({
  isPaused = false,
  size = 'md',
  state = 'rest',
  scheme = 'light',
}: {
  /** The symbol says what a press will do: Play while paused. */
  isPaused?: boolean;
  /** Lg is for touch. */
  size?: 'md' | 'lg';
  /** Paper only. In code this comes from the pointer and keyboard. */
  state?: 'rest' | 'hover' | 'focus';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
}) {
  const r = RING[scheme];

  return (
    <div
      layer-name="Media toggle"
      style={{
        display: 'flex',
        flexShrink: 0,
        alignItems: 'center',
        justifyContent: 'center',
        boxSizing: 'border-box',
        width: SIZE[size],
        height: SIZE[size],
        borderRadius: 'var(--ui-radius-full)',
        backgroundColor: state === 'hover' ? 'var(--ui-bg-media-floor)' : 'var(--ui-bg-media)',
        ...(state === 'focus' ? { boxShadow: '0 0 0 2px ' + r.gap + ', 0 0 0 4px ' + r.ring } : {}),
      }}
    >
      <svg layer-name="Symbol" width="16" height="16" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
        <path d={isPaused ? PLAY : PAUSE} style={{ fill: 'var(--ui-text-on-media)' }} />
      </svg>
    </div>
  );
}
