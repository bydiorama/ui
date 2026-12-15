// Avatar as a Paper component: a view of avatar.tsx (ADR 0034), not distributed.
const COLOR = {
  light: {
    well: 'var(--ui-bg-sunken)',
    ink: 'var(--ui-text-muted)',
    ring: 'var(--ui-bg-surface)',
    success: 'var(--ui-intent-success-fg)',
    danger: 'var(--ui-intent-danger-fg)',
  },
  dark: {
    well: 'var(--ui-dark-bg-sunken)',
    ink: 'var(--ui-dark-text-muted)',
    ring: 'var(--ui-dark-bg-surface)',
    success: 'var(--ui-dark-intent-success-fg)',
    danger: 'var(--ui-dark-intent-danger-fg)',
  },
};

const CAPTION = {
  fontSize: 'var(--ui-text-caption)',
  fontWeight: 'var(--ui-text-caption-weight)' as never,
  lineHeight: 'var(--ui-text-caption-leading)',
  letterSpacing: 'var(--ui-text-caption-tracking)',
};
const BODY = {
  fontSize: 'var(--ui-text-body-sm)',
  fontWeight: 'var(--ui-text-body-sm-weight)' as never,
  lineHeight: 'var(--ui-text-body-sm-leading)',
  letterSpacing: 'var(--ui-text-body-sm-tracking)',
};

const SIZE = {
  lg: { box: 48, radius: 'var(--ui-radius-md)', text: BODY, dot: 6, inset: 4 },
  md: { box: 32, radius: 'var(--ui-radius-md)', text: CAPTION, dot: 4, inset: 2 },
  sm: { box: 24, radius: 'var(--ui-radius-sm)', text: CAPTION, dot: 4, inset: 2 },
};

function getInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const first = words[0]?.[0] ?? '';
  const last = words.length > 1 ? (words[words.length - 1]?.[0] ?? '') : '';
  return (first + last).toUpperCase();
}

export default function Avatar({
  name = 'Miroslava Vrbová',
  src = '',
  initials = '',
  size = 'md',
  shape = 'soft',
  intent = 'none',
  scheme = 'light',
}: {
  /** The initials come from it. In code it is also what a screen reader says. */
  name?: string;
  /**
   * Empty shows the initials. In code, leave it out.
   * @control image
   */
  src?: string;
  /** Replaces the two letters taken from the name. */
  initials?: string;
  size?: 'lg' | 'md' | 'sm';
  shape?: 'soft' | 'full';
  /** A status dot. In code it also needs a statusLabel, and none is leaving it out. */
  intent?: 'none' | 'success' | 'neutral' | 'danger';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
}) {
  const c = COLOR[scheme];
  const box = SIZE[size];
  const radius = shape === 'full' ? 'var(--ui-radius-full)' : box.radius;

  return (
    <span
      layer-name="Avatar"
      style={{ position: 'relative', display: 'flex', flexShrink: 0, boxSizing: 'border-box', width: box.box, height: box.box, borderRadius: radius }}
    >
      <span
        layer-name="Frame"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: '100%',
          height: '100%',
          overflow: 'clip',
          borderRadius: radius,
          backgroundColor: src === '' ? c.well : 'transparent',
        }}
      >
        {src === '' ? (
          <span layer-name="Initials" style={{ fontFamily: 'var(--ui-font-body)', ...box.text, whiteSpace: 'nowrap', color: c.ink }}>
            {initials || getInitials(name)}
          </span>
        ) : (
          <img layer-name="Photo" src={src} alt={name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        )}
      </span>
      {intent !== 'none' && (
        <span
          layer-name="Status dot"
          style={{
            position: 'absolute',
            right: box.inset,
            bottom: box.inset,
            width: box.dot,
            height: box.dot,
            borderRadius: 'var(--ui-radius-full)',
            outline: '1.5px solid ' + c.ring,
            backgroundColor: intent === 'neutral' ? c.ink : c[intent],
          }}
        />
      )}
    </span>
  );
}
