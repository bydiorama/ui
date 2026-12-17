// Sidebar.Search as a Paper component: a view of sidebar.tsx (ADR 0034), not
// distributed. Its accessible name is not visible, so it is not drawn: code
// needs one in `label`.
const COLOR = {
  light: {
    fill: 'var(--ui-bg-base)',
    edge: 'var(--ui-border-subtle)',
    ink: 'var(--ui-nav-ink)',
    muted: 'var(--ui-nav-ink-muted)',
    placeholder: 'var(--ui-text-placeholder)',
    edgeFocus: 'var(--ui-border-focus)',
    focus: 'var(--ui-focus-ring-color)',
  },
  dark: {
    fill: 'var(--ui-dark-bg-base)',
    edge: 'var(--ui-dark-border-subtle)',
    ink: 'var(--ui-dark-nav-ink)',
    muted: 'var(--ui-dark-nav-ink-muted)',
    placeholder: 'var(--ui-dark-text-placeholder)',
    edgeFocus: 'var(--ui-dark-border-focus)',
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

// Griddy Search.
const SEARCH = 'm21.78 20.72-5.62-5.62A7.96 7.96 0 0 0 18 10c0-4.41-3.59-8-8-8s-8 3.59-8 8 3.59 8 8 8a7.96 7.96 0 0 0 5.1-1.84l5.62 5.62 1.06-1.06ZM10 16.5A6.506 6.506 0 0 1 3.5 10c0-3.585 2.915-6.5 6.5-6.5s6.5 2.915 6.5 6.5-2.915 6.5-6.5 6.5Z';

export default function SidebarSearch({
  placeholder = 'Search',
  value = '',
  state = 'rest',
  scheme = 'light',
}: {
  placeholder?: string;
  /** What is typed. Empty shows the placeholder. */
  value?: string;
  /** Paper only. In code this comes from the pointer and keyboard. */
  state?: 'rest' | 'focus';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
}) {
  const c = COLOR[scheme];
  const isFocused = state === 'focus';

  return (
    <div layer-name="Sidebar search" style={{ display: 'flex', flexDirection: 'column', flexShrink: 0, boxSizing: 'border-box', width: '100%', paddingInline: 'var(--ui-space-xs)', paddingBlock: 'var(--ui-space-md)' }}>
      <div
        layer-name="Field"
        style={{
          display: 'flex',
          alignItems: 'center',
          boxSizing: 'border-box',
          height: 'var(--ui-field-md-height)',
          gap: 'var(--ui-space-sm)',
          paddingInline: 'var(--ui-field-md-inset)',
          paddingBlock: 'var(--ui-space-xs)',
          borderRadius: 'var(--ui-radius-sm)',
          backgroundColor: c.fill,
          // An outline, so the edge takes no room and the text stays on the rows' lane.
          outline: '1px solid ' + (isFocused ? c.edgeFocus : c.edge),
          ...(isFocused ? { boxShadow: '0 0 0 2px ' + c.fill + ', 0 0 0 4px ' + c.focus } : {}),
        }}
      >
        <span layer-name="Value" style={{ ...BODY_MD, flexGrow: 1, flexBasis: 0, minWidth: 0, overflow: 'hidden', whiteSpace: 'nowrap', color: value ? c.ink : c.placeholder }}>
          {value || placeholder}
        </span>
        <span layer-name="Glyph" style={{ display: 'flex', flexShrink: 0, alignItems: 'center', padding: 4 }}>
          <svg layer-name="Search" width="16" height="16" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
            <path d={SEARCH} style={{ fill: c.muted }} />
          </svg>
        </span>
      </div>
    </div>
  );
}
