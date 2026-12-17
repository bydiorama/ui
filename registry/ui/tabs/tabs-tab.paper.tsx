// Tabs.Tab as a Paper component: a view of tabs.tsx (ADR 0034), not distributed.
// In code the tab reads isSelected, variant and orientation from its Tabs; a
// Paper component cannot, so set them here as on the list.
const COLOR = {
  light: {
    selected: 'var(--ui-bg-selected)',
    elevated: 'var(--ui-bg-elevated)',
    ground: 'var(--ui-bg-base)',
    primary: 'var(--ui-text-primary)',
    secondary: 'var(--ui-text-secondary)',
    muted: 'var(--ui-text-muted)',
    disabled: 'var(--ui-text-disabled)',
    ringGap: 'var(--ui-bg-base)',
    ring: 'var(--ui-focus-ring-color)',
  },
  dark: {
    selected: 'var(--ui-dark-bg-selected)',
    elevated: 'var(--ui-dark-bg-elevated)',
    ground: 'var(--ui-dark-bg-base)',
    primary: 'var(--ui-dark-text-primary)',
    secondary: 'var(--ui-dark-text-secondary)',
    muted: 'var(--ui-dark-text-muted)',
    disabled: 'var(--ui-dark-text-disabled)',
    ringGap: 'var(--ui-dark-bg-base)',
    ring: 'var(--ui-dark-focus-ring-color)',
  },
};

export default function Tab({
  children = 'Overview',
  isSelected = false,
  count = '',
  isDisabled = false,
  variant = 'enclosed',
  orientation = 'horizontal',
  state = 'rest',
  scheme = 'light',
}: {
  /** @label Label */
  children?: string;
  /** Set this on one tab per list. In code the Tabs value decides it. */
  isSelected?: boolean;
  /** A whole number. Empty hides it; in code, leave it out. */
  count?: string;
  isDisabled?: boolean;
  /** Match the list. */
  variant?: 'enclosed' | 'ghost';
  /** Match the list. */
  orientation?: 'horizontal' | 'vertical';
  /** Paper only. In code this comes from the pointer and keyboard. */
  state?: 'rest' | 'hover' | 'focus';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
}) {
  const c = COLOR[scheme];
  const isEnclosed = variant === 'enclosed';
  const isVertical = orientation === 'vertical';
  const ink = isDisabled ? c.disabled : isSelected ? c.primary : state === 'hover' ? c.secondary : c.muted;

  return (
    <button
      layer-name="Tab"
      style={{
        display: 'flex',
        flex: isEnclosed ? '1 1 0%' : '0 1 auto',
        alignSelf: isVertical ? 'stretch' : 'auto',
        alignItems: 'center',
        justifyContent: isVertical ? 'flex-start' : 'center',
        boxSizing: 'border-box',
        gap: 'var(--ui-space-xs)',
        minHeight: 24,
        paddingInline: 'var(--ui-space-sm)',
        paddingBlock: 'var(--ui-space-xs)',
        border: 'none',
        borderRadius: isEnclosed ? 'max(0px, calc(var(--ui-radius-md) - 3px - 1.5px))' : 'var(--ui-radius-md)',
        backgroundColor: isSelected ? c.selected : 'transparent',
        ...(state === 'focus' ? { boxShadow: '0 0 0 2px ' + c.ringGap + ', 0 0 0 4px ' + c.ring } : {}),
      }}
    >
      <span
        layer-name="Label"
        style={{
          fontFamily: 'var(--ui-font-body)',
          fontSize: 'var(--ui-text-button-sm)',
          fontWeight: 'var(--ui-text-button-sm-weight)' as never,
          lineHeight: 'var(--ui-text-button-sm-leading)',
          letterSpacing: 'var(--ui-text-button-sm-tracking)',
          whiteSpace: 'nowrap',
          color: ink,
        }}
      >
        {children}
      </span>
      {count !== '' && (
        <span
          layer-name="Count"
          style={{
            display: 'flex',
            flexShrink: 0,
            alignItems: 'center',
            justifyContent: 'center',
            boxSizing: 'border-box',
            minWidth: 16,
            minHeight: 16,
            paddingInline: 'var(--ui-space-xs)',
            borderRadius: 'var(--ui-radius-full)',
            backgroundColor: isSelected ? c.ground : c.elevated,
            fontFamily: 'var(--ui-font-body)',
            fontSize: 'var(--ui-text-label-sm)',
            fontWeight: 'var(--ui-text-label-sm-weight)' as never,
            lineHeight: 'var(--ui-text-label-sm-leading)',
            letterSpacing: 'var(--ui-text-label-sm-tracking)',
            fontVariantNumeric: 'tabular-nums',
            color: c.primary,
          }}
        >
          {count}
        </span>
      )}
    </button>
  );
}
