// Header with its Start, Nav and End, as a Paper component: a view of header.tsx
// (ADR 0034), not distributed. Code places the parts and the spacers between them;
// here a spacer sits on each side of the nav, which centres it.
// The affixed bar also blurs what is behind it, which Paper does not draw.
// The shadow is --ui-shadow-lg, which Paper cannot hold as a token.
import HeaderItem from './header-item.paper.tsx';

const COLOR = {
  light: {
    fill: 'var(--ui-bg-base)',
    affix: 'var(--ui-bg-affix)',
    edge: 'var(--ui-border-subtle)',
    shadowFar: 'color-mix(in srgb, var(--ui-text-primary) 9%, transparent)',
    shadowNear: 'color-mix(in srgb, var(--ui-text-primary) 5%, transparent)',
  },
  dark: {
    fill: 'var(--ui-dark-bg-base)',
    affix: 'var(--ui-dark-bg-affix)',
    edge: 'var(--ui-dark-border-subtle)',
    shadowFar: 'color-mix(in srgb, var(--ui-dark-bg-base) 14.4%, transparent)',
    shadowNear: 'color-mix(in srgb, var(--ui-dark-bg-base) 8%, transparent)',
  },
};

// fade-ramp.ts's two curves, as percentages, at every sixteenth of the depth.
const RAMP = {
  light: [0, 0.7, 2.1, 4.5, 8.2, 13.8, 21.3, 30.6, 41.5, 53.1, 64.4, 74.8, 83.4, 90.1, 94.9, 98.1, 100],
  dark: [0, 1, 2.8, 6, 10.8, 17.7, 26.7, 37.3, 48.8, 60.4, 71, 80.1, 87.3, 92.6, 96.3, 98.6, 100],
};

export default function Header({
  affix = 'none',
  state = 'rest',
  scheme = 'light',
  start,
  children = [
    <HeaderItem key="1" scheme={scheme} isCurrent>Overview</HeaderItem>,
    <HeaderItem key="2" scheme={scheme}>Projects</HeaderItem>,
    <HeaderItem key="3" scheme={scheme}>Reports</HeaderItem>,
  ],
  end,
}: {
  /** Pinned to the top of the page. Fade is `affix={{ fade: true }}` in code. */
  affix?: 'none' | 'pinned' | 'fade';
  /** Paper only. Affixed is a pinned bar with the page scrolled under it. */
  state?: 'rest' | 'affixed';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
  /** Leading controls: a brand mark, a back button. */
  start?: JSX.Element[];
  /** Header items. */
  children?: JSX.Element[];
  /** Trailing controls: a menu button, an avatar. */
  end?: JSX.Element[];
}) {
  const c = COLOR[scheme];
  const isAffixed = affix !== 'none' && state === 'affixed';
  const isFade = affix === 'fade';
  const stops = RAMP[scheme].map((percent, i) => 'color-mix(in srgb, ' + c.affix + ' ' + percent + '%, transparent) ' + i * 6.25 + '%');

  return (
    <div
      layer-name="Header"
      style={{
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        boxSizing: 'border-box',
        width: '100%',
        height: 48,
        gap: 'var(--ui-space-sm)',
        paddingInline: 'var(--ui-space-lg)',
        paddingBlock: 'var(--ui-space-sm)',
        backgroundColor: isAffixed ? c.affix : c.fill,
        ...(isAffixed && !isFade
          ? { boxShadow: 'inset 0 -1px 0 ' + c.edge + ', 0 8px 24px -4px ' + c.shadowFar + ', 0 2px 8px ' + c.shadowNear }
          : {}),
      }}
    >
      {start && (
        <div layer-name="Start" style={{ display: 'flex', alignItems: 'center', flexShrink: 0, gap: 'var(--ui-space-sm)' }}>
          {start}
        </div>
      )}
      <div layer-name="Spacer" style={{ flexGrow: 1, flexBasis: 0 }} />
      <div layer-name="Nav" style={{ display: 'flex', alignItems: 'center', gap: 'var(--ui-space-xs)', padding: 'var(--ui-space-xs)' }}>
        {children}
      </div>
      <div layer-name="Spacer" style={{ flexGrow: 1, flexBasis: 0 }} />
      {end && (
        <div layer-name="End" style={{ display: 'flex', alignItems: 'center', flexShrink: 0, gap: 'var(--ui-space-sm)' }}>
          {end}
        </div>
      )}
      {isAffixed && isFade && (
        <div
          layer-name="Fade"
          style={{
            position: 'absolute',
            top: '100%',
            left: 0,
            right: 0,
            height: 'var(--ui-space-3xl)',
            backgroundImage: 'linear-gradient(to top, ' + stops.join(', ') + ')',
          }}
        />
      )}
    </div>
  );
}
