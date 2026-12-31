// Skeleton as a Paper component: a view of skeleton.tsx (ADR 0034), not distributed.
// Not drawn: the sweep, which is motion. Resize the instance for the shape it
// stands in for; in code that is the className.
export default function Skeleton({
  scheme = 'light',
}: {
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
}) {
  return (
    <div
      layer-name="Skeleton"
      style={{
        width: '100%',
        height: 16,
        borderRadius: 'var(--ui-radius-sm)',
        backgroundColor: scheme === 'dark' ? 'var(--ui-dark-bg-sunken)' : 'var(--ui-bg-sunken)',
      }}
    />
  );
}
