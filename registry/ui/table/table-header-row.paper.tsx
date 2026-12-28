// Table's header row as a Paper component: a view of table.tsx (ADR 0034), not
// distributed. In code it comes from the columns.
import Checkbox from '../checkbox/checkbox.paper.tsx';
import TableHeaderCell from './table-header-cell.paper.tsx';

const SIZE = {
  sm: { height: 32, inset: 'var(--ui-space-md)', lane: 40 },
  md: { height: 40, inset: 'var(--ui-space-lg)', lane: 48 },
  lg: { height: 48, inset: 'var(--ui-space-xl)', lane: 64 },
};

export default function TableHeaderRow({
  size = 'md',
  isSelectable = false,
  selection = 'none',
  scheme = 'light',
  cells = [
    <TableHeaderCell key="1" scheme={scheme} size={size} isFirst={!isSelectable} header="Name" />,
    <TableHeaderCell key="2" scheme={scheme} size={size} header="Owner" />,
  ],
}: {
  /** Match the rows. */
  size?: 'lg' | 'md' | 'sm';
  /** Adds the checkbox that selects every row. */
  isSelectable?: boolean;
  /** Only when selectable. In code it comes from the rows. */
  selection?: 'none' | 'some' | 'all';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
  /** Table header cells. */
  cells?: JSX.Element[];
}) {
  const s = SIZE[size];

  return (
    <div layer-name="Table header row" style={{ display: 'flex', alignItems: 'center', boxSizing: 'border-box', width: '100%', height: s.height }}>
      {isSelectable && (
        <div layer-name="Select all" style={{ flexShrink: 0, boxSizing: 'border-box', width: s.lane, paddingLeft: s.inset }}>
          <Checkbox scheme={scheme} isLabelHidden isChecked={selection === 'all'} isIndeterminate={selection === 'some'} />
        </div>
      )}
      {cells}
    </div>
  );
}
