// CardSorting as a Paper component: a view of card-sorting.tsx (ADR 0034), not
// distributed. Its name is not visible, so it is not drawn: code needs one in
// `label`.
import CardSortingItem from './card-sorting-item.paper.tsx';

export default function CardSorting({
  children = [
    <CardSortingItem key="first" label="Brand guidelines" />,
    <CardSortingItem key="second" label="Business cards" />,
    <CardSortingItem key="third" label="Email signatures" />,
  ],
}: {
  /** Card sorting items, in their order. */
  children?: JSX.Element[];
}) {
  return (
    <div layer-name="Card sorting" style={{ display: 'flex', flexDirection: 'column', flexShrink: 0, width: '100%', gap: 'var(--ui-space-sm)' }}>
      {children}
    </div>
  );
}
