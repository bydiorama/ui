// Sidebar.Item as a Paper component: a view of sidebar.tsx (ADR 0034), not
// distributed. It is the row with a label; for a row that holds a control, put
// the control in a frame with --ui-space-xs padding, which is Sidebar.Slot.
// Drawn at the default density; the compact row is not.
const COLOR = {
  light: {
    ink: 'var(--ui-nav-ink)',
    muted: 'var(--ui-nav-ink-muted)',
    disabled: 'var(--ui-nav-ink-disabled)',
    hover: 'var(--ui-nav-hover-bg)',
    current: 'var(--ui-nav-active-bg)',
    gap: 'var(--ui-bg-base)',
    focus: 'var(--ui-focus-ring-color)',
  },
  dark: {
    ink: 'var(--ui-dark-nav-ink)',
    muted: 'var(--ui-dark-nav-ink-muted)',
    disabled: 'var(--ui-dark-nav-ink-disabled)',
    hover: 'var(--ui-dark-nav-hover-bg)',
    current: 'var(--ui-dark-nav-active-bg)',
    gap: 'var(--ui-dark-bg-base)',
    focus: 'var(--ui-dark-focus-ring-color)',
  },
};

const ROW = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-body-lg)',
  fontWeight: 'var(--ui-text-body-lg-weight)' as never,
  lineHeight: 'var(--ui-leading-normal)',
  letterSpacing: 'var(--ui-text-body-lg-tracking)',
};

export default function SidebarItem({
  children = 'Brand guidelines',
  isInSection = false,
  isCurrent = false,
  isDisabled = false,
  state = 'rest',
  scheme = 'light',
  icon,
  trailing,
}: {
  /** @label Label */
  children?: string;
  /** Under a section's label. In code the section says so. */
  isInSection?: boolean;
  /** The page the reader is on. */
  isCurrent?: boolean;
  isDisabled?: boolean;
  /** Paper only. In code this comes from the pointer and keyboard. */
  state?: 'rest' | 'hover' | 'focus';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
  /** 16px, in the label's ink. */
  icon?: JSX.Element;
  /** A badge with a count. */
  trailing?: JSX.Element;
}) {
  const c = COLOR[scheme];
  const rested = isCurrent && !isDisabled ? c.current : 'transparent';
  const fill = state === 'hover' && !isCurrent && !isDisabled ? c.hover : rested;
  const ink = isInSection || isCurrent ? c.muted : c.ink;

  return (
    <div
      layer-name="Sidebar item"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexShrink: 0,
        boxSizing: 'border-box',
        width: '100%',
        minHeight: 'var(--ui-nav-row-min-height)',
        gap: 'var(--ui-space-sm)',
        paddingInline: 'var(--ui-row-inset)',
        paddingBlock: 'var(--ui-row-block-inset)',
        borderRadius: 'var(--ui-radius-sm)',
        backgroundColor: fill,
        ...(state === 'focus' ? { boxShadow: '0 0 0 2px ' + c.gap + ', 0 0 0 4px ' + c.focus } : {}),
      }}
    >
      <span layer-name="Start" style={{ display: 'flex', alignItems: 'center', minWidth: 0, gap: 'var(--ui-space-sm)' }}>
        {icon && (
          <span layer-name="Icon" style={{ display: 'flex', flexShrink: 0 }}>
            {icon}
          </span>
        )}
        <span layer-name="Label" style={{ ...ROW, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: isDisabled ? c.disabled : ink }}>
          {children}
        </span>
      </span>
      {trailing}
    </div>
  );
}
