// SiteHeader's open menu as a Paper component: a view of site-header.tsx
// (ADR 0034), not distributed. It fills the frame it is in, which is the screen.
import Button from '../button/button.paper.tsx';
import Sheet from '../sheet/sheet.paper.tsx';
import SiteHeaderMenuItem from './site-header-menu-item.paper.tsx';

const COLOR = {
  light: { ink: 'var(--ui-text-primary)', muted: 'var(--ui-text-muted)' },
  dark: { ink: 'var(--ui-dark-text-primary)', muted: 'var(--ui-dark-text-muted)' },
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
const BODY_SM = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-body-sm)',
  fontWeight: 'var(--ui-text-body-sm-weight)' as never,
  lineHeight: 'var(--ui-text-body-sm-leading)',
  letterSpacing: 'var(--ui-text-body-sm-tracking)',
};

export default function SiteHeaderMenu({
  brand = 'Diorama',
  cta = 'Book a call',
  closeText = 'Close',
  menuFooter = 'studio@diorama.example',
  scheme = 'light',
  wordmark,
  items = [
    <SiteHeaderMenuItem key="1" scheme={scheme} label="Work" />,
    <SiteHeaderMenuItem key="2" scheme={scheme} label="Studio" isCurrent />,
    <SiteHeaderMenuItem key="3" scheme={scheme} label="Journal" />,
  ],
}: {
  /** The name of the site. */
  brand?: string;
  /** The button's label. Empty hides it. In code, leave it out. */
  cta?: string;
  closeText?: string;
  /** A line under the button. Empty hides it. In code, leave it out. */
  menuFooter?: string;
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
  /** A drawn name, 20px high, in place of Brand. */
  wordmark?: JSX.Element;
  /** Site header menu items. */
  items?: JSX.Element[];
}) {
  const c = COLOR[scheme];

  return (
    <Sheet
      side="top"
      scheme={scheme}
      content={[
        <div key="1" layer-name="Bar" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0, boxSizing: 'border-box', height: 48, paddingLeft: 'var(--ui-space-lg)', paddingRight: 'var(--ui-space-sm)' }}>
          <div layer-name="Start" style={{ display: 'flex', alignItems: 'center', flexShrink: 0, minHeight: 32 }}>
            {wordmark || (
              <span layer-name="Brand" style={{ ...TITLE_SM, whiteSpace: 'nowrap', color: c.ink }}>
                {brand}
              </span>
            )}
          </div>
          <div layer-name="Close button" style={{ display: 'flex', alignItems: 'center', flexShrink: 0, height: 44, paddingInline: 'var(--ui-space-sm)', borderRadius: 'var(--ui-radius-sm)' }}>
            <span layer-name="Close text" style={{ ...LABEL_MD, whiteSpace: 'nowrap', color: c.ink }}>
              {closeText}
            </span>
          </div>
        </div>,
        <div key="2" layer-name="Nav" style={{ display: 'flex', flexDirection: 'column', flexGrow: 1, flexBasis: 0, boxSizing: 'border-box', paddingInline: 'var(--ui-space-lg)', paddingTop: 'var(--ui-space-xl)' }}>
          {items}
        </div>,
        <div key="3" layer-name="Foot" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flexShrink: 0, boxSizing: 'border-box', gap: 'var(--ui-space-md)', paddingInline: 'var(--ui-space-lg)', paddingTop: 'var(--ui-space-xl)', paddingBottom: 'var(--ui-space-2xl)' }}>
          {cta && <Button scheme={scheme} size="lg" isFullWidth>{cta}</Button>}
          {menuFooter && (
            <span layer-name="Footer" style={{ ...BODY_SM, color: c.muted }}>
              {menuFooter}
            </span>
          )}
        </div>,
      ]}
    />
  );
}
