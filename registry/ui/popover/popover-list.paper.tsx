// Popover.Content with variant="list", its search and its footer, as a Paper
// component: a view of popover.tsx (ADR 0034), not distributed.
// The shadow is --ui-shadow-md, which Paper cannot hold as a token.
import PopoverRow from './popover-row.paper.tsx';

const COLOR = {
  light: {
    fill: 'var(--ui-bg-surface)',
    edge: 'var(--ui-border-subtle)',
    focus: 'var(--ui-border-focus)',
    icon: 'var(--ui-text-muted)',
    ink: 'var(--ui-text-primary)',
    placeholder: 'var(--ui-text-placeholder)',
    shadowFar: 'color-mix(in srgb, var(--ui-text-primary) 14%, transparent)',
    shadowNear: 'color-mix(in srgb, var(--ui-text-primary) 8%, transparent)',
  },
  dark: {
    fill: 'var(--ui-dark-bg-surface)',
    edge: 'var(--ui-dark-border-subtle)',
    focus: 'var(--ui-dark-border-focus)',
    icon: 'var(--ui-dark-text-muted)',
    ink: 'var(--ui-dark-text-primary)',
    placeholder: 'var(--ui-dark-text-placeholder)',
    shadowFar: 'color-mix(in srgb, var(--ui-dark-bg-base) 22.4%, transparent)',
    shadowNear: 'color-mix(in srgb, var(--ui-dark-bg-base) 12.8%, transparent)',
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
const SEARCH =
  'm21.78 20.72-5.62-5.62A7.96 7.96 0 0 0 18 10c0-4.41-3.59-8-8-8s-8 3.59-8 8 3.59 8 8 8a7.96 7.96 0 0 0 5.1-1.84l5.62 5.62 1.06-1.06ZM10 16.5A6.506 6.506 0 0 1 3.5 10c0-3.585 2.915-6.5 6.5-6.5s6.5 2.915 6.5 6.5-2.915 6.5-6.5 6.5Z';

export default function PopoverList({
  placeholder = 'Search',
  value = '',
  state = 'rest',
  scheme = 'light',
  children = [<PopoverRow key="first" />, <PopoverRow key="second">Business cards</PopoverRow>, <PopoverRow key="third">Presentations</PopoverRow>],
  footer,
}: {
  /** The search field's. Empty hides the search. */
  placeholder?: string;
  /** What is typed in the search. */
  value?: string;
  /** Paper only. Focus is in the search, as when the panel opens. */
  state?: 'rest' | 'focus';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
  /** Popover rows. */
  children?: JSX.Element[];
  /** Rows or two buttons under a line. */
  footer?: JSX.Element[];
}) {
  const c = COLOR[scheme];

  return (
    <div
      layer-name="Popover list"
      style={{
        display: 'flex',
        flexDirection: 'column',
        boxSizing: 'border-box',
        width: 280,
        overflow: 'hidden',
        border: '1px solid ' + c.edge,
        borderRadius: 'var(--ui-radius-md)',
        backgroundColor: c.fill,
        boxShadow: '0 1px 3px ' + c.shadowFar + ', 0 0.5px 1.5px ' + c.shadowNear,
      }}
    >
      {placeholder && (
        <div
          layer-name="Search row"
          style={{
            display: 'flex',
            flexShrink: 0,
            alignItems: 'center',
            boxSizing: 'border-box',
            height: 36,
            gap: 'var(--ui-space-sm)',
            paddingInline: 'var(--ui-space-md)',
            borderBottom: '1px solid ' + (state === 'focus' ? c.focus : c.edge),
          }}
        >
          <svg layer-name="Search" width="16" height="16" viewBox="0 0 24 24" fill={c.icon} style={{ flexShrink: 0 }}>
            <path d={SEARCH} />
          </svg>
          <span layer-name="Field" style={{ ...BODY_MD, flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, color: value ? c.ink : c.placeholder }}>
            {value || placeholder}
          </span>
        </div>
      )}
      <div layer-name="List" style={{ display: 'flex', flexDirection: 'column', padding: 'var(--ui-space-xs)' }}>
        {children}
      </div>
      {footer && (
        <div layer-name="Footer" style={{ display: 'flex', flexShrink: 0, flexDirection: 'column', boxSizing: 'border-box', padding: 'var(--ui-space-xs)', borderTop: '1px solid ' + c.edge }}>
          {footer}
        </div>
      )}
    </div>
  );
}
