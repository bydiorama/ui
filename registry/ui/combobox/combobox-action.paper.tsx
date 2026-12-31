// ComboboxAction as a Paper component: a view of combobox.tsx (ADR 0034), not
// distributed. It goes in a Combobox's action slot.
const COLOR = {
  light: {
    hover: 'var(--ui-bg-hover)',
    ink: 'var(--ui-text-primary)',
  },
  dark: {
    hover: 'var(--ui-dark-bg-hover)',
    ink: 'var(--ui-dark-text-primary)',
  },
};

const BODY_MD = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-body-md)',
  fontWeight: 'var(--ui-text-body-md-weight)' as never,
  lineHeight: 'var(--ui-text-body-md-leading)',
  letterSpacing: 'var(--ui-text-body-md-tracking)',
};

export default function ComboboxAction({
  children = 'Search everything',
  state = 'rest',
  scheme = 'light',
  icon,
}: {
  /** @label Label */
  children?: string;
  /** Paper only. Hover is also the row the arrow keys are on. */
  state?: 'rest' | 'hover';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
  icon?: JSX.Element;
}) {
  const c = COLOR[scheme];

  return (
    <div
      layer-name="Combobox action"
      style={{
        display: 'flex',
        alignItems: 'center',
        flexShrink: 0,
        boxSizing: 'border-box',
        width: '100%',
        minHeight: 'var(--ui-row-min-height)',
        gap: 'var(--ui-space-sm)',
        paddingLeft: 'var(--ui-row-inset)',
        // The options' mark lane, kept empty.
        paddingRight: 'calc(var(--ui-row-inset) + var(--ui-space-sm) + 16px)',
        paddingBlock: 'var(--ui-row-block-inset)',
        borderRadius: 'var(--ui-radius-sm)',
        ...(state === 'hover' ? { backgroundColor: c.hover } : {}),
      }}
    >
      {icon}
      <span layer-name="Label" style={{ ...BODY_MD, flexGrow: 1, flexBasis: 0, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: c.ink }}>
        {children}
      </span>
    </div>
  );
}
