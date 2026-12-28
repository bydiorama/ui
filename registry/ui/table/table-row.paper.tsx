// One row of Table as a Paper component: a view of table.tsx (ADR 0034), not
// distributed. In code the rows are an array, and the table has the size and the
// selection.
import Checkbox from '../checkbox/checkbox.paper.tsx';
import TableCell from './table-cell.paper.tsx';

const COLOR = {
  light: {
    fill: 'var(--ui-bg-surface)',
    hover: 'var(--ui-bg-hover)',
    selected: 'var(--ui-bg-accent-subtle)',
    selectedHover: 'var(--ui-bg-accent-subtle-hover)',
    line: 'var(--ui-bg-elevated)',
    ring: 'var(--ui-focus-ring-color)',
    well: 'var(--ui-bg-sunken)',
  },
  dark: {
    fill: 'var(--ui-dark-bg-surface)',
    hover: 'var(--ui-dark-bg-hover)',
    selected: 'var(--ui-dark-bg-accent-subtle)',
    selectedHover: 'var(--ui-dark-bg-accent-subtle-hover)',
    line: 'var(--ui-dark-bg-elevated)',
    ring: 'var(--ui-dark-focus-ring-color)',
    well: 'var(--ui-dark-bg-sunken)',
  },
};

const SIZE = {
  sm: { height: 36, inset: 'var(--ui-space-md)', lane: 40 },
  md: { height: 44, inset: 'var(--ui-space-lg)', lane: 48 },
  lg: { height: 56, inset: 'var(--ui-space-xl)', lane: 64 },
};

export default function TableRow({
  size = 'md',
  isSelectable = false,
  isSelected = false,
  isDisabled = false,
  isLoading = false,
  isFirst = false,
  isLast = false,
  state = 'rest',
  scheme = 'light',
  cells = [
    <TableCell key="1" scheme={scheme} size={size} isDisabled={isDisabled} isLoading={isLoading} isFirst={!isSelectable} isPrimary>
      Spring launch
    </TableCell>,
    <TableCell key="2" scheme={scheme} size={size} isDisabled={isDisabled} isLoading={isLoading}>
      Mara Lind
    </TableCell>,
  ],
  details,
}: {
  size?: 'lg' | 'md' | 'sm';
  /** Adds the checkbox. */
  isSelectable?: boolean;
  isSelected?: boolean;
  /** It cannot be selected. */
  isDisabled?: boolean;
  /** Match its cells. */
  isLoading?: boolean;
  /** Rounds the top corners. Code knows it from the order. */
  isFirst?: boolean;
  /** Drops the line under it. Code knows it from the order. */
  isLast?: boolean;
  /** Paper only. A row reacts only when it is selectable. In code this comes from the pointer and keyboard. */
  state?: 'rest' | 'hover' | 'focus';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
  /** Table cells. */
  cells?: JSX.Element[];
  /** What the row opens, under it. */
  details?: JSX.Element;
}) {
  const c = COLOR[scheme];
  const s = SIZE[size];
  const isHover = isSelectable && !isDisabled && state === 'hover';
  const isFocus = isSelectable && !isDisabled && state === 'focus';
  const rest = isSelected ? c.selected : c.fill;

  return (
    <div layer-name="Table row" style={{ display: 'flex', flexDirection: 'column', boxSizing: 'border-box', width: '100%' }}>
      <div
        layer-name="Cells"
        style={{
          display: 'flex',
          flexShrink: 0,
          alignItems: 'center',
          boxSizing: 'border-box',
          width: '100%',
          height: s.height,
          ...(isLast || details ? {} : { borderBottom: '1px solid ' + c.line }),
          borderTopLeftRadius: isFirst ? 'var(--ui-radius-md)' : 0,
          borderTopRightRadius: isFirst ? 'var(--ui-radius-md)' : 0,
          backgroundColor: isHover ? (isSelected ? c.selectedHover : c.hover) : rest,
          ...(isFocus ? { outline: '2px solid ' + c.ring, outlineOffset: '-2px' } : {}),
        }}
      >
        {isSelectable && (
          <div layer-name="Select" style={{ flexShrink: 0, boxSizing: 'border-box', width: s.lane, paddingLeft: s.inset }}>
            {isLoading ? (
              <div layer-name="Checkbox loading" style={{ width: 18, height: 18, borderRadius: 'var(--ui-radius-sm)', backgroundColor: c.well }} />
            ) : (
              <Checkbox scheme={scheme} isLabelHidden isChecked={isSelected} isDisabled={isDisabled} state={isFocus ? 'focus' : 'rest'} />
            )}
          </div>
        )}
        {cells}
      </div>
      {details && (
        <div
          layer-name="Details"
          style={{
            boxSizing: 'border-box',
            width: '100%',
            paddingInline: s.inset,
            paddingBlock: 'var(--ui-space-md)',
            ...(isLast ? {} : { borderBottom: '1px solid ' + c.line }),
            backgroundColor: rest,
          }}
        >
          {details}
        </div>
      )}
    </div>
  );
}
