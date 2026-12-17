// Menu.Item as a Paper component: a view of menu.tsx (ADR 0034), not distributed.
// Drawn at the default density; the compact row is not.
const COLOR = {
  light: {
    ink: 'var(--ui-text-primary)',
    disabled: 'var(--ui-text-disabled)',
    hover: 'var(--ui-bg-hover)',
  },
  dark: {
    ink: 'var(--ui-dark-text-primary)',
    disabled: 'var(--ui-dark-text-disabled)',
    hover: 'var(--ui-dark-bg-hover)',
  },
};

const BODY_MD = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-body-md)',
  fontWeight: 'var(--ui-text-body-md-weight)' as never,
  lineHeight: 'var(--ui-text-body-md-leading)',
  letterSpacing: 'var(--ui-text-body-md-tracking)',
};

export default function MenuItem({
  children = 'Rename',
  isDisabled = false,
  state = 'rest',
  scheme = 'light',
  icon,
  trailing,
}: {
  /** @label Label */
  children?: string;
  isDisabled?: boolean;
  /** Paper only. Highlighted, by the pointer or the arrow keys. */
  state?: 'rest' | 'hover';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
  /** 16px, in the row's ink. */
  icon?: JSX.Element;
  /** A shortcut or a glyph at the end. */
  trailing?: JSX.Element;
}) {
  const c = COLOR[scheme];

  return (
    <div
      layer-name="Menu item"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        boxSizing: 'border-box',
        width: '100%',
        minHeight: 'var(--ui-row-min-height)',
        gap: 'var(--ui-space-sm)',
        paddingInline: 'var(--ui-row-inset)',
        paddingBlock: 'var(--ui-row-block-inset)',
        borderRadius: 'var(--ui-radius-sm)',
        backgroundColor: state === 'hover' ? c.hover : 'transparent',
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
