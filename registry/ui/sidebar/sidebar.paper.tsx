// Sidebar as a Paper component: a view of sidebar.tsx (ADR 0034), not
// distributed. It is as tall as its rows, or as the height set on the instance.
// Three parts are layout, so they are frames and not components: Sidebar.Group is
// a row of controls with --ui-space-sm padding, Sidebar.Slot a frame with
// --ui-space-xs padding around one control, and Sidebar.Spacer an empty frame that
// fills. In a Sheet, put the parts in the Sheet's content and not a Sidebar.
import SidebarItem from './sidebar-item.paper.tsx';

const COLOR = {
  light: { fill: 'var(--ui-nav-bg)', label: 'var(--ui-nav-ink-muted)' },
  dark: { fill: 'var(--ui-dark-nav-bg)', label: 'var(--ui-dark-nav-ink-muted)' },
};

const LABEL_SM = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-label-sm)',
  fontWeight: 'var(--ui-text-label-sm-weight)' as never,
  lineHeight: 'var(--ui-text-label-sm-leading)',
  letterSpacing: 'var(--ui-text-label-sm-tracking)',
};

export default function Sidebar({
  label = 'Primary',
  isLabelHidden = true,
  scheme = 'light',
  children = [
    <SidebarItem key="1" scheme={scheme} isCurrent>Overview</SidebarItem>,
    <SidebarItem key="2" scheme={scheme}>Projects</SidebarItem>,
    <SidebarItem key="3" scheme={scheme}>Reports</SidebarItem>,
  ],
}: {
  /** Names the navigation. */
  label?: string;
  isLabelHidden?: boolean;
  /** Paper only. In code this comes from the page. Set it on each part too. */
  scheme?: 'light' | 'dark';
  /** Sidebar items, sections and the other parts. */
  children?: JSX.Element[];
}) {
  const c = COLOR[scheme];

  return (
    <div
      layer-name="Sidebar"
      style={{
        display: 'flex',
        flexDirection: 'column',
        flexShrink: 0,
        boxSizing: 'border-box',
        width: 'var(--ui-nav-width)',
        overflow: 'clip',
        borderRadius: 'var(--ui-radius-lg)',
        backgroundColor: c.fill,
      }}
    >
      <div layer-name="Body" style={{ display: 'flex', flexDirection: 'column', flexGrow: 1, minHeight: 0, padding: 'var(--ui-space-sm)' }}>
        {!isLabelHidden && (
          <span layer-name="Label" style={{ ...LABEL_SM, flexShrink: 0, paddingInline: 'var(--ui-row-inset)', paddingTop: 'var(--ui-space-xs)', paddingBottom: 'var(--ui-space-sm)', color: c.label }}>
            {label}
          </span>
        )}
        {children}
      </div>
    </div>
  );
}
