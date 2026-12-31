// One column's header in Table as a Paper component: a view of table.tsx (ADR
// 0034), not distributed. In code the columns are an array, and the table has the
// size and the sort.
const COLOR = {
  light: {
    hover: 'var(--ui-bg-hover)',
    ring: 'var(--ui-focus-ring-color)',
    primary: 'var(--ui-text-primary)',
    muted: 'var(--ui-text-muted)',
  },
  dark: {
    hover: 'var(--ui-dark-bg-hover)',
    ring: 'var(--ui-dark-focus-ring-color)',
    primary: 'var(--ui-dark-text-primary)',
    muted: 'var(--ui-dark-text-muted)',
  },
};

const LABEL_SM = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-label-sm)',
  fontWeight: 'var(--ui-text-label-sm-weight)' as never,
  lineHeight: 'var(--ui-text-label-sm-leading)',
  letterSpacing: 'var(--ui-text-label-sm-tracking)',
};

// Griddy ChevronDown.
const CHEVRON =
  'M12 16.54c-.32 0-.64-.12-.885-.365L3.97 9.03l1.06-1.06L12 14.94l6.97-6.97 1.06 1.06-7.145 7.145a1.245 1.245 0 0 1-.885.365Z';

const SIZE = {
  sm: { height: 32, inset: 'var(--ui-space-md)' },
  md: { height: 40, inset: 'var(--ui-space-lg)' },
  lg: { height: 48, inset: 'var(--ui-space-xl)' },
};

export default function TableHeaderCell({
  header = 'Name',
  isHeaderHidden = false,
  width = 0,
  align = 'start',
  isSortable = false,
  sort = 'none',
  isFirst = false,
  size = 'md',
  state = 'rest',
  scheme = 'light',
}: {
  header?: string;
  isHeaderHidden?: boolean;
  /**
   * In pixels. 0 shares what is left; in code, leave it out. Match the column's cells.
   * @min 0
   */
  width?: number;
  /** End is for numbers. */
  align?: 'start' | 'end';
  isSortable?: boolean;
  /** Only when sortable. In code it is on the table. */
  sort?: 'none' | 'ascending' | 'descending';
  /** The first column, when there are no checkboxes. Code knows it from the order. */
  isFirst?: boolean;
  /** Match the row. */
  size?: 'lg' | 'md' | 'sm';
  /** Paper only, when sortable. In code this comes from the pointer and keyboard. */
  state?: 'rest' | 'hover' | 'focus';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
}) {
  const c = COLOR[scheme];
  const s = SIZE[size];
  const isSorted = isSortable && sort !== 'none';
  const isHover = isSortable && state === 'hover';
  const ink = isSorted || isHover ? c.primary : c.muted;

  return (
    <div
      layer-name="Table header cell"
      style={{ boxSizing: 'border-box', minWidth: 0, ...(width > 0 ? { flexShrink: 0, width } : { flexGrow: 1, flexShrink: 1, flexBasis: 0 }) }}
    >
      <div
        layer-name="Header"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: align === 'end' ? 'flex-end' : 'flex-start',
          boxSizing: 'border-box',
          width: '100%',
          height: s.height,
          gap: 'var(--ui-space-xs)',
          paddingLeft: isFirst ? s.inset : 0,
          paddingRight: s.inset,
          backgroundColor: isHover ? c.hover : 'transparent',
          ...(isSortable && state === 'focus' ? { outline: '2px solid ' + c.ring, outlineOffset: '-2px' } : {}),
        }}
      >
        {!isHeaderHidden && (
          <span layer-name="Label" style={{ ...LABEL_SM, ...(isSorted ? { fontWeight: 'var(--ui-weight-bold)' as never } : {}), color: ink }}>
            {header}
          </span>
        )}
        {isSortable && (
          <svg layer-name="Sort" width="16" height="16" viewBox="0 0 24 24" fill={ink} style={{ flexShrink: 0, opacity: isSorted ? 1 : state === 'rest' ? 0 : 0.4 }}>
            <path d={CHEVRON} transform={sort === 'ascending' ? 'rotate(180 12 12)' : 'rotate(0 12 12)'} />
          </svg>
        )}
      </div>
    </div>
  );
}
