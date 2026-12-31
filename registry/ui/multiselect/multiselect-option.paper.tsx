// One option of a Multiselect as a Paper component: a view of multiselect.tsx
// (ADR 0034), not distributed. Multiselect draws these from its items.
const COLOR = {
  light: {
    hover: 'var(--ui-bg-hover)',
    selected: 'var(--ui-bg-elevated)',
    ink: 'var(--ui-text-primary)',
    disabled: 'var(--ui-text-disabled)',
    box: 'var(--ui-bg-surface)',
    edge: 'var(--ui-border-control)',
    boxOff: 'var(--ui-bg-sunken)',
    edgeOff: 'var(--ui-border-subtle)',
    accent: 'var(--ui-bg-accent)',
    check: 'var(--ui-text-on-accent)',
  },
  dark: {
    hover: 'var(--ui-dark-bg-hover)',
    selected: 'var(--ui-dark-bg-elevated)',
    ink: 'var(--ui-dark-text-primary)',
    disabled: 'var(--ui-dark-text-disabled)',
    box: 'var(--ui-dark-bg-surface)',
    edge: 'var(--ui-dark-border-control)',
    boxOff: 'var(--ui-dark-bg-sunken)',
    edgeOff: 'var(--ui-dark-border-subtle)',
    accent: 'var(--ui-dark-bg-accent)',
    check: 'var(--ui-dark-text-on-accent)',
  },
};

// Griddy Check.
const CHECK = 'M8.75 18.29c-.32 0-.64-.12-.885-.365l-4.645-4.65 1.06-1.06 4.47 4.47 10.97-10.97 1.06 1.06L9.635 17.92a1.245 1.245 0 0 1-.885.365v.005Z';

export default function MultiselectOption({
  children = 'Brand strategy',
  isSelected = false,
  isDisabled = false,
  state = 'rest',
  scheme = 'light',
}: {
  /** @label Label */
  children?: string;
  isSelected?: boolean;
  isDisabled?: boolean;
  /** Paper only. Hover is also the option the arrow keys are on. */
  state?: 'rest' | 'hover';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
}) {
  const c = COLOR[scheme];
  const box = isDisabled
    ? { fill: c.boxOff, edge: c.edgeOff, check: c.disabled }
    : isSelected
      ? { fill: c.accent, edge: c.accent, check: c.check }
      : { fill: c.box, edge: c.edge, check: c.check };

  return (
    <div
      layer-name="Multiselect option"
      style={{
        display: 'flex',
        alignItems: 'center',
        flexShrink: 0,
        boxSizing: 'border-box',
        width: '100%',
        minHeight: 'var(--ui-row-min-height)',
        gap: 'var(--ui-space-sm)',
        paddingInline: 'var(--ui-row-inset)',
        paddingBlock: 'var(--ui-row-block-inset)',
        borderRadius: 'var(--ui-radius-sm)',
        ...(state === 'hover' && !isDisabled ? { backgroundColor: c.hover } : isSelected ? { backgroundColor: c.selected } : {}),
      }}
    >
      <span
        layer-name="Box"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          boxSizing: 'border-box',
          width: 18,
          height: 18,
          border: '1px solid ' + box.edge,
          borderRadius: 'var(--ui-radius-sm)',
          backgroundColor: box.fill,
        }}
      >
        {isSelected && (
          <svg layer-name="Check" width="14" height="14" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
            <path d={CHECK} style={{ fill: box.check }} />
          </svg>
        )}
      </span>
      <span
        layer-name="Label"
        style={{
          flexGrow: 1,
          flexBasis: 0,
          fontFamily: 'var(--ui-font-body)',
          fontSize: 'var(--ui-text-button-sm)',
          fontWeight: 'var(--ui-text-button-sm-weight)' as never,
          lineHeight: 'var(--ui-text-button-sm-leading)',
          letterSpacing: 'var(--ui-text-button-sm-tracking)',
          color: isDisabled ? c.disabled : c.ink,
        }}
      >
        {children}
      </span>
    </div>
  );
}
