// Avatar.Group as a Paper component: a view of avatar.tsx (ADR 0034), not distributed.
import Avatar from './avatar.paper.tsx';

const COLOR = {
  light: { well: 'var(--ui-bg-sunken)', ink: 'var(--ui-text-muted)', seam: 'var(--ui-bg-surface)' },
  dark: { well: 'var(--ui-dark-bg-sunken)', ink: 'var(--ui-dark-text-muted)', seam: 'var(--ui-dark-bg-surface)' },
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
  lg: { box: 48, radius: 'var(--ui-radius-md)', text: BODY },
  md: { box: 32, radius: 'var(--ui-radius-md)', text: CAPTION },
  sm: { box: 24, radius: 'var(--ui-radius-sm)', text: CAPTION },
};

export default function AvatarGroup({
  max = 0,
  size = 'md',
  shape = 'soft',
  scheme = 'light',
  children = [
    <Avatar key="first" name="Miroslava Vrbová" />,
    <Avatar key="second" name="Tomáš Novák" />,
    <Avatar key="third" name="Eva Horváthová" />,
  ],
}: {
  /** How many to show before the rest become +N. 0 shows all; in code, leave it out. */
  max?: number;
  /** Set it on each avatar too. */
  size?: 'lg' | 'md' | 'sm';
  /** Set it on each avatar too. */
  shape?: 'soft' | 'full';
  /** Paper only. In code this comes from the page. Set it on each avatar too. */
  scheme?: 'light' | 'dark';
  children?: JSX.Element[];
}) {
  const c = COLOR[scheme];
  const box = SIZE[size];
  const radius = shape === 'full' ? 'var(--ui-radius-full)' : box.radius;
  // Paper hands over an emptied slot as null.
  const all = children ?? [];
  const shown = max > 0 ? all.slice(0, max) : all;
  const hidden = all.length - shown.length;
  const getSeam = (isFirst: boolean) => ({
    borderRadius: radius,
    marginLeft: isFirst ? 0 : -4,
    boxShadow: isFirst ? 'none' : '-1.5px 0 0 0 ' + c.seam,
  });

  return (
    <span layer-name="Avatar group" style={{ display: 'flex', alignItems: 'center', width: 'fit-content' }}>
      {shown.map((child, i) => (
        <span key={child.key ?? i} layer-name="Seat" style={{ display: 'flex', flexShrink: 0, ...getSeam(i === 0) }}>
          {child}
        </span>
      ))}
      {hidden > 0 && (
        <span
          layer-name="Overflow"
          style={{
            display: 'flex',
            flexShrink: 0,
            alignItems: 'center',
            justifyContent: 'center',
            boxSizing: 'border-box',
            width: box.box,
            height: box.box,
            ...getSeam(shown.length === 0),
            backgroundColor: c.well,
          }}
        >
          <span layer-name="Count" style={{ fontFamily: 'var(--ui-font-body)', ...box.text, whiteSpace: 'nowrap', color: c.ink }}>
            {'+' + hidden}
          </span>
        </span>
      )}
    </span>
  );
}
