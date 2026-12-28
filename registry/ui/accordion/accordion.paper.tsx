// Accordion as a Paper component: a view of accordion.tsx (ADR 0034), not distributed.
import AccordionItem from './accordion-item.paper.tsx';

export default function Accordion({
  children = [
    <AccordionItem key="first" isOpen />,
    <AccordionItem key="second" title="How long does it take?" />,
    <AccordionItem key="third" title="Who will I work with?" />,
  ],
}: {
  /** Accordion items. Set variant and scheme on each one. */
  children?: JSX.Element[];
}) {
  return (
    <div layer-name="Accordion" style={{ display: 'flex', flexDirection: 'column', boxSizing: 'border-box', width: '100%', gap: 'var(--ui-space-xs)' }}>
      {children}
    </div>
  );
}
