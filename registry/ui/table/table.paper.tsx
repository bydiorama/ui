// Table as a Paper component: a view of table.tsx (ADR 0034), not distributed. In
// code the columns and the rows are arrays; here they are layers, and Paper has no
// table layout, so a column's cells share a width by having the same Width.
import TableHeaderCell from './table-header-cell.paper.tsx';
import TableHeaderRow from './table-header-row.paper.tsx';
import TableRow from './table-row.paper.tsx';

const COLOR = {
  light: {
    frame: 'var(--ui-bg-elevated)',
    edge: 'var(--ui-border-subtle)',
    body: 'var(--ui-bg-surface)',
  },
  dark: {
    frame: 'var(--ui-dark-bg-elevated)',
    edge: 'var(--ui-dark-border-subtle)',
    body: 'var(--ui-dark-bg-surface)',
  },
};

export default function Table({
  scheme = 'light',
  head = (
    <TableHeaderRow
      scheme={scheme}
      cells={[<TableHeaderCell key="1" scheme={scheme} isFirst header="Name" />, <TableHeaderCell key="2" scheme={scheme} header="Owner" />]}
    />
  ),
  rows = [<TableRow key="1" scheme={scheme} isFirst />, <TableRow key="2" scheme={scheme} />, <TableRow key="3" scheme={scheme} isLast />],
  empty,
}: {
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
  /** A Table header row. */
  head?: JSX.Element;
  /** Table rows. */
  rows?: JSX.Element[];
  /** An Empty state, in place of the rows. */
  empty?: JSX.Element;
}) {
  const c = COLOR[scheme];

  return (
    <div
      layer-name="Table"
      style={{
        boxSizing: 'border-box',
        width: '100%',
        padding: 'var(--ui-space-xs)',
        border: '1px solid ' + c.edge,
        borderRadius: 'var(--ui-radius-lg)',
        backgroundColor: c.frame,
      }}
    >
      <div
        layer-name="Grid"
        style={{ display: 'flex', flexDirection: 'column', width: '100%', overflow: 'clip', borderRadius: 'max(0px, calc(var(--ui-radius-lg) - var(--ui-space-xs) - 1px))' }}
      >
        {head}
        {empty ? (
          <div
            layer-name="Empty"
            style={{ width: '100%', borderTopLeftRadius: 'var(--ui-radius-md)', borderTopRightRadius: 'var(--ui-radius-md)', backgroundColor: c.body }}
          >
            {empty}
          </div>
        ) : (
          rows
        )}
      </div>
    </div>
  );
}
