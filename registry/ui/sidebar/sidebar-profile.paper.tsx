// Sidebar.Profile as a Paper component: a view of sidebar.tsx (ADR 0034), not
// distributed.
const COLOR = {
  light: {
    ink: 'var(--ui-nav-ink)',
    muted: 'var(--ui-nav-ink-muted)',
    email: 'var(--ui-text-muted)',
    hover: 'var(--ui-nav-hover-bg)',
    gap: 'var(--ui-bg-base)',
    focus: 'var(--ui-focus-ring-color)',
  },
  dark: {
    ink: 'var(--ui-dark-nav-ink)',
    muted: 'var(--ui-dark-nav-ink-muted)',
    email: 'var(--ui-dark-text-muted)',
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
const BUTTON_SM = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-button-sm)',
  fontWeight: 'var(--ui-text-button-sm-weight)' as never,
  lineHeight: 'var(--ui-text-button-sm-leading)',
  letterSpacing: 'var(--ui-text-button-sm-tracking)',
};

// Griddy ChevronRight.
const CHEVRON = 'm9.03 20.03-1.06-1.06L14.94 12 7.97 5.03l1.06-1.06 7.145 7.145c.485.485.485 1.28 0 1.77L9.03 20.03Z';

export default function SidebarProfile({
  name = 'Miroslava Vrbová',
  email = 'miroslava@diorama.example',
  state = 'rest',
  scheme = 'light',
  avatar,
}: {
  name?: string;
  /** Empty hides it. In code, leave it out. */
  email?: string;
  /** Paper only. In code this comes from the pointer and keyboard. */
  state?: 'rest' | 'hover' | 'focus';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
  /** An Avatar. */
  avatar?: JSX.Element;
}) {
  const c = COLOR[scheme];

  return (
    <div layer-name="Sidebar profile" style={{ display: 'flex', flexShrink: 0, boxSizing: 'border-box', width: '100%', paddingInline: 'var(--ui-space-sm)', paddingBlock: 'var(--ui-space-xs)' }}>
      <div
        layer-name="Row"
        style={{
          display: 'flex',
          alignItems: 'center',
          boxSizing: 'border-box',
          width: '100%',
          gap: 'var(--ui-space-sm)',
          padding: 'var(--ui-space-xs)',
          borderRadius: 'var(--ui-radius-sm)',
          backgroundColor: state === 'hover' ? c.hover : 'transparent',
          ...(state === 'focus' ? { boxShadow: '0 0 0 2px ' + c.gap + ', 0 0 0 4px ' + c.focus } : {}),
        }}
      >
        {avatar && (
          <span layer-name="Avatar" style={{ display: 'flex', flexShrink: 0, alignItems: 'center', width: 32, height: 32 }}>
            {avatar}
          </span>
        )}
        <span layer-name="Text" style={{ display: 'flex', flexDirection: 'column', flexGrow: 1, flexBasis: 0, minWidth: 0, gap: 'var(--ui-space-xs)' }}>
          <span layer-name="Name" style={{ ...ROW, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: c.ink }}>
            {name}
          </span>
          {email && (
            <span layer-name="Email" style={{ ...BUTTON_SM, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: c.email }}>
              {email}
            </span>
          )}
        </span>
        <svg layer-name="ChevronRight" width="16" height="16" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
          <path d={CHEVRON} style={{ fill: c.muted }} />
        </svg>
      </div>
    </div>
  );
}
