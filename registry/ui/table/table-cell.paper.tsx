// One cell of Table as a Paper component: a view of table.tsx (ADR 0034), not
// distributed. In code a column has a function that draws it.
const COLOR = {
  light: {
    primary: 'var(--ui-text-primary)',
    secondary: 'var(--ui-text-secondary)',
    muted: 'var(--ui-text-muted)',
    well: 'var(--ui-bg-sunken)',
  },
  dark: {
    primary: 'var(--ui-dark-text-primary)',
    secondary: 'var(--ui-dark-text-secondary)',
    muted: 'var(--ui-dark-text-muted)',
    well: 'var(--ui-dark-bg-sunken)',
  },
};

const SIZE = {
  sm: { font: 'var(--ui-text-body-sm)', inset: 'var(--ui-space-md)' },
  md: { font: 'var(--ui-text-body-md)', inset: 'var(--ui-space-lg)' },
  lg: { font: 'var(--ui-text-body-lg)', inset: 'var(--ui-space-xl)' },
};
const LENGTH = { short: '40%', medium: '60%', long: '80%' };

export default function TableCell({
  children = 'Spring launch',
  width = 0,
  align = 'start',
  isNumeric = false,
  isPrimary = false,
  isDisabled = false,
  isLoading = false,
  loadingLength = 'medium',
  isFirst = false,
  size = 'md',
  scheme = 'light',
  content,
}: {
  /** @label Text */
  children?: string;
  /**
   * In pixels. 0 shares what is left; in code, leave it out. Match the column's header.
   * @min 0
   */
  width?: number;
  align?: 'start' | 'end';
  /** Figures of one width, at the end. */
  isNumeric?: boolean;
  /** The column that names the row. The first one, unless code says otherwise. */
  isPrimary?: boolean;
  /** Match the row. */
  isDisabled?: boolean;
  /** Match the row. */
  isLoading?: boolean;
  /** Vary it from cell to cell. Code does it. */
  loadingLength?: 'short' | 'medium' | 'long';
  /** The first column, when there are no checkboxes. Code knows it from the order. */
  isFirst?: boolean;
  /** Match the row. */
  size?: 'lg' | 'md' | 'sm';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
  /** A Badge, an Avatar or any layer, in place of the text. */
  content?: JSX.Element;
}) {
  const c = COLOR[scheme];
  const s = SIZE[size];
  const isEnd = align === 'end' || isNumeric;

  return (
    <div
      layer-name="Table cell"
      style={{ boxSizing: 'border-box', minWidth: 0, ...(width > 0 ? { flexShrink: 0, width } : { flexGrow: 1, flexShrink: 1, flexBasis: 0 }) }}
    >
      <div
        layer-name="Content"
        style={{ display: 'flex', justifyContent: isEnd ? 'flex-end' : 'flex-start', boxSizing: 'border-box', width: '100%', paddingLeft: isFirst ? s.inset : 0, paddingRight: s.inset }}
      >
        {isLoading ? (
          <div layer-name="Loading" style={{ width: LENGTH[loadingLength], height: 10, borderRadius: 'var(--ui-radius-sm)', backgroundColor: c.well }} />
        ) : content ? (
          content
        ) : (
          <span
            layer-name="Text"
            style={{
              minWidth: 0,
              fontFamily: 'var(--ui-font-body)',
              fontSize: s.font,
              fontWeight: (isPrimary ? 'var(--ui-weight-medium)' : 'var(--ui-weight-regular)') as never,
              lineHeight: 'var(--ui-leading-normal)',
              letterSpacing: 'var(--ui-tracking-normal)',
              textAlign: isEnd ? 'right' : 'left',
              ...(isNumeric ? { fontVariantNumeric: 'tabular-nums' } : {}),
              color: isDisabled ? c.muted : isPrimary ? c.primary : c.secondary,
            }}
          >
            {children}
          </span>
        )}
      </div>
    </div>
  );
}
