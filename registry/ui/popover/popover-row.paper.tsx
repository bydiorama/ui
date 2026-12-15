// Popover.Row as a Paper component: a view of popover.tsx (ADR 0034), not distributed.
const COLOR = {
  light: {
    ink: 'var(--ui-text-primary)',
    disabled: 'var(--ui-text-disabled)',
    hover: 'var(--ui-bg-hover)',
    gap: 'var(--ui-bg-base)',
    focus: 'var(--ui-focus-ring-color)',
  },
  dark: {
    ink: 'var(--ui-dark-text-primary)',
    disabled: 'var(--ui-dark-text-disabled)',
    hover: 'var(--ui-dark-bg-hover)',
    gap: 'var(--ui-dark-bg-base)',
    focus: 'var(--ui-dark-focus-ring-color)',
  },
};

const BODY_MD = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-body-md)',
  fontWeight: 'var(--ui-text-body-md-weight)' as never,
  lineHeight: 'var(--ui-text-body-md-leading)',
  letterSpacing: 'var(--ui-text-body-md-tracking)',
};

export default function PopoverRow({
  children = 'Brand guidelines',
  isHighlighted = false,
  isDisabled = false,
  state = 'rest',
  scheme = 'light',
  icon,
  trailing,
}: {
  /** @label Label */
  children?: string;
  /** The row the arrow keys are on. */
  isHighlighted?: boolean;
  isDisabled?: boolean;
  /** Paper only. In code this comes from the pointer and keyboard. */
  state?: 'rest' | 'hover' | 'focus';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
  /** 16px, in the row's ink. */
  icon?: JSX.Element;
  /** The selected check, or a count. */
  trailing?: JSX.Element;
}) {
  const c = COLOR[scheme];
  const isLit = !isDisabled && (isHighlighted || state === 'hover');

  return (
    <div
      layer-name="Popover row"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        boxSizing: 'border-box',
        width: '100%',
        minHeight: 32,
        gap: 'var(--ui-space-sm)',
        paddingInline: 'var(--ui-space-sm)',
        paddingBlock: 'var(--ui-space-xs)',
        borderRadius: 'var(--ui-radius-sm)',
        backgroundColor: isLit ? c.hover : 'transparent',
        ...(state === 'focus' ? { boxShadow: '0 0 0 2px ' + c.gap + ', 0 0 0 4px ' + c.focus } : {}),
      }}
    >
      <span layer-name="Start" style={{ display: 'flex', alignItems: 'center', minWidth: 0, gap: 'var(--ui-space-sm)' }}>
        {icon}
        <span layer-name="Label" style={{ ...BODY_MD, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: isDisabled ? c.disabled : c.ink }}>
          {children}
        </span>
      </span>
      {trailing}
    </div>
  );
}
