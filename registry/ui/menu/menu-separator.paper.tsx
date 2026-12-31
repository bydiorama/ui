// Menu.Separator as a Paper component: a view of menu.tsx (ADR 0034), not distributed.
// A gap, not a line: groups are set apart by space.
export default function MenuSeparator() {
  return <div layer-name="Menu separator" style={{ flexShrink: 0, height: 1, marginBlock: 'var(--ui-space-sm)' }} />;
}
