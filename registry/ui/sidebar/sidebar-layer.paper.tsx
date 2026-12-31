// Sidebar.Layer as a Paper component: a view of sidebar.tsx (ADR 0034), not
// distributed. It replaces the navigation, so it is the sidebar's only child.
import ChromeControl from '../header/chrome-control.paper.tsx';
import SidebarItem from './sidebar-item.paper.tsx';

const COLOR = {
  light: { ink: 'var(--ui-nav-ink)', control: 'var(--ui-text-primary)' },
  dark: { ink: 'var(--ui-dark-nav-ink)', control: 'var(--ui-dark-text-primary)' },
};

const ROW = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-body-lg)',
  fontWeight: 'var(--ui-text-body-lg-weight)' as never,
  lineHeight: 'var(--ui-leading-normal)',
  letterSpacing: 'var(--ui-text-body-lg-tracking)',
};

// Griddy ChevronLeft.
const BACK = 'm14.97 20.03-7.145-7.145a1.258 1.258 0 0 1 0-1.77L14.97 3.97l1.06 1.06L9.06 12l6.97 6.97-1.06 1.06Z';

export default function SidebarLayer({
  title = 'Profile settings',
  scheme = 'light',
  children = [
    <SidebarItem key="1" scheme={scheme}>Account</SidebarItem>,
    <SidebarItem key="2" scheme={scheme}>Sign out</SidebarItem>,
  ],
}: {
  title?: string;
  /** Paper only. In code this comes from the page. Set it on each part too. */
  scheme?: 'light' | 'dark';
  /** Sidebar parts. */
  children?: JSX.Element[];
}) {
  const c = COLOR[scheme];

  return (
    <div layer-name="Sidebar layer" style={{ display: 'flex', flexDirection: 'column', flexGrow: 1, width: '100%' }}>
      <div layer-name="Back" style={{ display: 'flex', flexShrink: 0, alignItems: 'center', paddingInline: 'var(--ui-space-sm)', paddingBlock: 'var(--ui-space-md)' }}>
        <ChromeControl scheme={scheme}>
          <svg layer-name="ChevronLeft" width="16" height="16" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
            <path d={BACK} style={{ fill: c.control }} />
          </svg>
        </ChromeControl>
      </div>
      <div
        layer-name="Title row"
        style={{
          display: 'flex',
          flexShrink: 0,
          alignItems: 'center',
          boxSizing: 'border-box',
          width: '100%',
          minHeight: 'var(--ui-nav-row-min-height)',
          paddingInline: 'var(--ui-row-inset)',
          paddingBlock: 'var(--ui-row-block-inset)',
        }}
      >
        <span layer-name="Title" style={{ ...ROW, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: c.ink }}>
          {title}
        </span>
      </div>
      {children}
    </div>
  );
}
