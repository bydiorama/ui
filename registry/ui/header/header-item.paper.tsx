// Header.Item as a Paper component: a view of header.tsx (ADR 0034), not distributed.
const COLOR = {
  light: {
    ink: 'var(--ui-text-primary)',
    muted: 'var(--ui-text-muted)',
    hover: 'var(--ui-bg-elevated)',
    gap: 'var(--ui-bg-base)',
    focus: 'var(--ui-focus-ring-color)',
  },
  dark: {
    ink: 'var(--ui-dark-text-primary)',
    muted: 'var(--ui-dark-text-muted)',
    hover: 'var(--ui-dark-bg-elevated)',
    gap: 'var(--ui-dark-bg-base)',
    focus: 'var(--ui-dark-focus-ring-color)',
  },
};

const BUTTON_SM = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-button-sm)',
  fontWeight: 'var(--ui-text-button-sm-weight)' as never,
  lineHeight: 'var(--ui-text-button-sm-leading)',
  letterSpacing: 'var(--ui-text-button-sm-tracking)',
};
const LABEL_MD = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-label-md)',
  fontWeight: 'var(--ui-text-label-md-weight)' as never,
  lineHeight: 'var(--ui-text-label-md-leading)',
  letterSpacing: 'var(--ui-text-label-md-tracking)',
};

export default function HeaderItem({
  children = 'Projects',
  variant = 'default',
  isCurrent = false,
  isOverMedia = false,
  state = 'rest',
  scheme = 'light',
  icon,
  trailing,
}: {
  /** @label Label */
  children?: string;
  /** Quiet is for a marketing site: a larger label and no fill. */
  variant?: 'default' | 'quiet';
  /** The page the reader is on. */
  isCurrent?: boolean;
  /** Over a photograph, in a Site Header. In code the bar says so. Quiet only. */
  isOverMedia?: boolean;
  /** Paper only. In code this comes from the pointer and keyboard. */
  state?: 'rest' | 'hover' | 'focus';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
  /** 16px, in the label's ink. */
  icon?: JSX.Element;
  /** A 16px chevron, on an item that opens a menu. */
  trailing?: JSX.Element;
}) {
  const c = COLOR[scheme];
  const isQuiet = variant === 'quiet';
  // The default item steps back when it is current. The quiet one is already back, and steps up.
  const isMuted = isQuiet ? !isCurrent && state !== 'hover' : isCurrent;
  // The media inks are the same in both schemes.
  const ink = isQuiet && isOverMedia ? { ink: 'var(--ui-text-on-media)', muted: 'var(--ui-text-on-media-muted)' } : c;

  return (
    <div
      layer-name="Header item"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        boxSizing: 'border-box',
        minHeight: isQuiet ? 32 : 24,
        gap: 'var(--ui-space-xs)',
        paddingInline: 'var(--ui-space-sm)',
        paddingBlock: 'var(--ui-space-xs)',
        borderRadius: 'var(--ui-radius-sm)',
        backgroundColor: state === 'hover' && !isQuiet ? c.hover : 'transparent',
        ...(state === 'focus' ? { boxShadow: '0 0 0 2px ' + c.gap + ', 0 0 0 4px ' + c.focus } : {}),
      }}
    >
      {icon}
      <span layer-name="Label" style={{ ...(isQuiet ? LABEL_MD : BUTTON_SM), whiteSpace: 'nowrap', color: isMuted ? ink.muted : ink.ink }}>
        {children}
      </span>
      {trailing}
    </div>
  );
}
