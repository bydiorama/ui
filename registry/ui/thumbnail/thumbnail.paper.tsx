// Thumbnail as a Paper component: a view of thumbnail.tsx (ADR 0034), not distributed.
const COLOR = {
  light: {
    well: 'var(--ui-bg-sunken)',
    ink: 'var(--ui-text-muted)',
    spinner: 'var(--ui-border-subtle)',
    ringGap: 'var(--ui-bg-base)',
    ring: 'var(--ui-focus-ring-color)',
  },
  dark: {
    well: 'var(--ui-dark-bg-sunken)',
    ink: 'var(--ui-dark-text-muted)',
    spinner: 'var(--ui-dark-border-subtle)',
    ringGap: 'var(--ui-dark-bg-base)',
    ring: 'var(--ui-dark-focus-ring-color)',
  },
};

// A stand-in picture, so an instance with no props shows what it is.
const PICTURE =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><rect width="96" height="96" fill="lightsteelblue"/><circle cx="68" cy="30" r="9" fill="white"/><path d="M0 96V70l28-26 24 24 14-12 30 28v12Z" fill="slategray"/></svg>',
  );

// Griddy Close.
const CLOSE =
  'm20.28 4.78-1.06-1.06L12 10.94 4.78 3.72 3.72 4.78 10.94 12l-7.22 7.22 1.06 1.06L12 13.06l7.22 7.22 1.06-1.06L13.06 12l7.22-7.22Z';

export default function Thumbnail({
  src = PICTURE,
  isLoading = false,
  state = 'rest',
  scheme = 'light',
}: {
  /** @control image */
  src?: string;
  /** Shows a spinner in place of the picture. */
  isLoading?: boolean;
  /** Paper only. Hover and focus show the remove control, which code has when onRemove is set. */
  state?: 'rest' | 'hover' | 'focus';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
}) {
  const c = COLOR[scheme];

  return (
    <span layer-name="Thumbnail" style={{ position: 'relative', display: 'flex', flexShrink: 0, width: 48, height: 48 }}>
      <span
        layer-name="Frame"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: '100%',
          height: '100%',
          overflow: 'clip',
          borderRadius: 'var(--ui-radius-md)',
          outline: '1.5px solid ' + c.well,
          outlineOffset: '-1.5px',
          backgroundColor: c.well,
        }}
      >
        {isLoading ? (
          <svg layer-name="Spinner" width="16" height="16" viewBox="0 0 16 16" fill="none" strokeWidth="1.5">
            <circle cx="8" cy="8" r="7.25" stroke={c.spinner} />
            <path d="M2.87 2.87a7.25 7.25 0 0 1 10.26 0" stroke={c.ink} />
          </svg>
        ) : (
          <img layer-name="Picture" src={src} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        )}
      </span>
      {state !== 'rest' && (
        <span
          layer-name="Remove"
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxSizing: 'border-box',
            width: 16,
            height: 16,
            padding: 2,
            borderRadius: 'var(--ui-radius-sm)',
            backgroundColor: c.well,
            ...(state === 'focus' ? { boxShadow: '0 0 0 2px ' + c.ringGap + ', 0 0 0 4px ' + c.ring } : {}),
          }}
        >
          <svg layer-name="Cross" width="12" height="12" viewBox="0 0 24 24" fill={c.ink}>
            <path d={CLOSE} />
          </svg>
        </span>
      )}
    </span>
  );
}
