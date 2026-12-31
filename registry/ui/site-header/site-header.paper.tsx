// SiteHeader as a Paper component: a view of site-header.tsx (ADR 0034), not
// distributed. Over media, set it on top of the frame that holds the photograph:
// the bar has no fill of its own and its scrim reaches 32px below it. The open menu
// is its own component, Site Header Menu.
// The shadow is --ui-shadow-lg, which Paper cannot hold as a token.
import Button from '../button/button.paper.tsx';
import HeaderItem from '../header/header-item.paper.tsx';

const COLOR = {
  light: {
    fill: 'var(--ui-bg-base)',
    affix: 'var(--ui-bg-affix)',
    edge: 'var(--ui-border-subtle)',
    ink: 'var(--ui-text-primary)',
    shadowFar: 'color-mix(in srgb, var(--ui-text-primary) 9%, transparent)',
    shadowNear: 'color-mix(in srgb, var(--ui-text-primary) 5%, transparent)',
  },
  dark: {
    fill: 'var(--ui-dark-bg-base)',
    affix: 'var(--ui-dark-bg-affix)',
    edge: 'var(--ui-dark-border-subtle)',
    ink: 'var(--ui-dark-text-primary)',
    shadowFar: 'color-mix(in srgb, var(--ui-dark-bg-base) 14.4%, transparent)',
    shadowNear: 'color-mix(in srgb, var(--ui-dark-bg-base) 8%, transparent)',
  },
};

const TITLE_SM = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-title-sm)',
  fontWeight: 'var(--ui-text-title-sm-weight)' as never,
  lineHeight: 'var(--ui-text-title-sm-leading)',
  letterSpacing: 'var(--ui-text-title-sm-tracking)',
};
const LABEL_MD = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-label-md)',
  fontWeight: 'var(--ui-text-label-md-weight)' as never,
  lineHeight: 'var(--ui-text-label-md-leading)',
  letterSpacing: 'var(--ui-text-label-md-tracking)',
};

// fade-ramp.ts's two curves, as percentages, at every sixteenth of the depth.
const RAMP = {
  light: [0, 0.7, 2.1, 4.5, 8.2, 13.8, 21.3, 30.6, 41.5, 53.1, 64.4, 74.8, 83.4, 90.1, 94.9, 98.1, 100],
  dark: [0, 1, 2.8, 6, 10.8, 17.7, 26.7, 37.3, 48.8, 60.4, 71, 80.1, 87.3, 92.6, 96.3, 98.6, 100],
};
// The scrim's 72%, held for the bar's 48px and then let go along the dark curve.
// The stops are shares of the 80px: Paper drops a gradient with stops in pixels.
const SCRIM = [72, 71.3, 70, 67.7, 64.2, 59.3, 52.8, 45.1, 36.9, 28.5, 20.9, 14.3, 9.1, 5.3, 2.7, 1, 0];

export default function SiteHeader({
  brand = 'Diorama',
  cta = 'Book a call',
  affix = 'pinned',
  isCollapsed = false,
  isOverMedia = false,
  scrim = true,
  menuText = 'Menu',
  state = 'rest',
  scheme = 'light',
  wordmark,
  items = [
    <HeaderItem key="1" scheme={scheme} isOverMedia={isOverMedia && state === 'rest'} variant="quiet">Work</HeaderItem>,
    <HeaderItem key="2" scheme={scheme} isOverMedia={isOverMedia && state === 'rest'} variant="quiet" isCurrent>Studio</HeaderItem>,
    <HeaderItem key="3" scheme={scheme} isOverMedia={isOverMedia && state === 'rest'} variant="quiet">Journal</HeaderItem>,
  ],
}: {
  /** The name of the site. */
  brand?: string;
  /** The button's label. Empty hides it. In code, leave it out. */
  cta?: string;
  /** Pinned to the top of the page. Fade is `affix={{ fade: true }}` in code. */
  affix?: 'none' | 'pinned' | 'fade';
  /** Below `collapseBelow`: the name and Menu. In code the window's width says so. */
  isCollapsed?: boolean;
  /** Over a photograph at the top of the page. Set it on each item too. */
  isOverMedia?: boolean;
  /** The shade behind the bar over media. Off only over a photograph that is always dark. */
  scrim?: boolean;
  /** Collapsed only. */
  menuText?: string;
  /** Paper only. Affixed is a pinned bar with the page scrolled under it. */
  state?: 'rest' | 'affixed';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
  /** A drawn name, 20px high, in place of Brand. */
  wordmark?: JSX.Element;
  /** Quiet header items. */
  items?: JSX.Element[];
}) {
  const c = COLOR[scheme];
  const isAffixed = affix !== 'none' && state === 'affixed';
  const isFade = affix === 'fade';
  const isOnMedia = isOverMedia && !isAffixed;
  const ink = isOnMedia ? 'var(--ui-text-on-media)' : c.ink;
  const resting = isOnMedia ? 'transparent' : c.fill;
  const fade = RAMP[scheme].map((percent, i) => 'color-mix(in srgb, ' + c.affix + ' ' + percent + '%, transparent) ' + i * 6.25 + '%');
  const shade = SCRIM.map((percent, i) => 'color-mix(in srgb, var(--ui-bg-media) ' + percent + '%, transparent) ' + (60 + i * 2.5) + '%');

  return (
    <div
      layer-name="Site header"
      style={{
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        flexShrink: 0,
        boxSizing: 'border-box',
        width: '100%',
        height: 48,
        gap: 'var(--ui-space-sm)',
        paddingLeft: isCollapsed ? 'var(--ui-space-lg)' : 'var(--ui-space-xl)',
        // Collapsed, Menu's own padding makes up the rest, so its word ends on the lane.
        paddingRight: isCollapsed ? 'var(--ui-space-sm)' : 'var(--ui-space-xl)',
        paddingBlock: 'var(--ui-space-sm)',
        backgroundColor: isAffixed ? c.affix : resting,
        ...(isAffixed ? { backdropFilter: 'blur(8px)' } : {}),
        ...(isAffixed && !isFade
          ? { boxShadow: 'inset 0 -1px 0 ' + c.edge + ', 0 8px 24px -4px ' + c.shadowFar + ', 0 2px 8px ' + c.shadowNear }
          : {}),
      }}
    >
      {isOnMedia && scrim && (
        <div
          layer-name="Scrim"
          style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 80, backgroundImage: 'linear-gradient(to bottom, color-mix(in srgb, var(--ui-bg-media) 72%, transparent) 0%, ' + shade.join(', ') + ')' }}
        />
      )}
      <div layer-name="Start" style={{ position: 'relative', display: 'flex', alignItems: 'center', flexShrink: 0, minHeight: 32 }}>
        {wordmark || (
          <span layer-name="Brand" style={{ ...TITLE_SM, whiteSpace: 'nowrap', color: ink }}>
            {brand}
          </span>
        )}
      </div>
      <div layer-name="Spacer" style={{ flexGrow: 1, flexBasis: 0 }} />
      {!isCollapsed && (
        <div layer-name="Nav" style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 'var(--ui-space-xs)', padding: 'var(--ui-space-xs)' }}>
          {items}
        </div>
      )}
      <div layer-name="End" style={{ position: 'relative', display: 'flex', alignItems: 'center', flexShrink: 0 }}>
        {isCollapsed && (
          <div layer-name="Menu button" style={{ display: 'flex', alignItems: 'center', height: 44, paddingInline: 'var(--ui-space-sm)', borderRadius: 'var(--ui-radius-sm)' }}>
            <span layer-name="Menu text" style={{ ...LABEL_MD, whiteSpace: 'nowrap', color: ink }}>
              {menuText}
            </span>
          </div>
        )}
        {!isCollapsed && cta && <Button scheme={scheme}>{cta}</Button>}
      </div>
      {isAffixed && isFade && (
        <div
          layer-name="Fade"
          style={{
            position: 'absolute',
            top: '100%',
            left: 0,
            right: 0,
            height: 'var(--ui-space-3xl)',
            backgroundImage: 'linear-gradient(to top, ' + fade.join(', ') + ')',
          }}
        />
      )}
    </div>
  );
}
