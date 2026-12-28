// Sidebar.Section as a Paper component: a view of sidebar.tsx (ADR 0034), not
// distributed.
import SidebarItem from './sidebar-item.paper.tsx';

const COLOR = {
  light: {
    ink: 'var(--ui-nav-ink)',
    hover: 'var(--ui-nav-hover-bg)',
    gap: 'var(--ui-bg-base)',
    focus: 'var(--ui-focus-ring-color)',
  },
  dark: {
    ink: 'var(--ui-dark-nav-ink)',
    hover: 'var(--ui-dark-nav-hover-bg)',
    gap: 'var(--ui-dark-bg-base)',
    focus: 'var(--ui-dark-focus-ring-color)',
  },
};

const ROW = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-body-lg)',
  fontWeight: 'var(--ui-weight-bold)' as never,
  lineHeight: 'var(--ui-leading-normal)',
  letterSpacing: 'var(--ui-text-body-lg-tracking)',
};

// Griddy ChevronDown.
const CHEVRON = 'M12 16.54c-.32 0-.64-.12-.885-.365L3.97 9.03l1.06-1.06L12 14.94l6.97-6.97 1.06 1.06-7.145 7.145a1.245 1.245 0 0 1-.885.365Z';

export default function SidebarSection({
  label = 'Brand',
  isCollapsible = false,
  isOpen = true,
  state = 'rest',
  scheme = 'light',
  icon,
  children = [
    <SidebarItem key="1" scheme={scheme} isInSection>Brand concept</SidebarItem>,
    <SidebarItem key="2" scheme={scheme} isInSection>Brand guidelines</SidebarItem>,
  ],
}: {
  label?: string;
  /** Adds the chevron, and the label opens and closes the rows. */
  isCollapsible?: boolean;
  /** Only when collapsible. */
  isOpen?: boolean;
  /** Paper only. The label, by the pointer and keyboard. Only when collapsible. */
  state?: 'rest' | 'hover' | 'focus';
  /** Paper only. In code this comes from the page. Set it on each item too. */
  scheme?: 'light' | 'dark';
  /** 16px, in the label's ink. */
  icon?: JSX.Element;
  /** Sidebar items, with Is in section on. */
  children?: JSX.Element[];
}) {
  const c = COLOR[scheme];

  return (
    <div layer-name="Sidebar section" style={{ display: 'flex', flexDirection: 'column', flexShrink: 0, width: '100%' }}>
      <div
        layer-name="Label row"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          boxSizing: 'border-box',
          width: '100%',
          minHeight: 'var(--ui-nav-row-min-height)',
          gap: 'var(--ui-space-sm)',
          paddingInline: 'var(--ui-row-inset)',
          paddingBlock: 'var(--ui-row-block-inset)',
          borderRadius: 'var(--ui-radius-sm)',
          backgroundColor: isCollapsible && state === 'hover' ? c.hover : 'transparent',
          ...(isCollapsible && state === 'focus' ? { boxShadow: '0 0 0 2px ' + c.gap + ', 0 0 0 4px ' + c.focus } : {}),
        }}
      >
        <span layer-name="Start" style={{ display: 'flex', alignItems: 'center', minWidth: 0, gap: 'var(--ui-space-sm)' }}>
          {icon && (
            <span layer-name="Icon" style={{ display: 'flex', flexShrink: 0 }}>
              {icon}
            </span>
          )}
          <span layer-name="Label" style={{ ...ROW, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: c.ink }}>
            {label}
          </span>
        </span>
        {isCollapsible && (
          <svg layer-name="ChevronDown" width="16" height="16" viewBox="0 0 24 24" style={{ flexShrink: 0, ...(isOpen ? { transform: 'rotate(180deg)' } : {}) }}>
            <path d={CHEVRON} style={{ fill: c.ink }} />
          </svg>
        )}
      </div>
      {(isOpen || !isCollapsible) && (
        <div layer-name="Rows" style={{ display: 'flex', flexDirection: 'column', width: '100%' }}>
          {children}
        </div>
      )}
    </div>
  );
}
