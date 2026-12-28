// One option of a Combobox as a Paper component: a view of combobox.tsx
// (ADR 0034), not distributed. Set isLink for an item with an href.
const COLOR = {
  light: {
    hover: 'var(--ui-bg-hover)',
    ink: 'var(--ui-text-primary)',
    muted: 'var(--ui-text-muted)',
    disabled: 'var(--ui-text-disabled)',
  },
  dark: {
    hover: 'var(--ui-dark-bg-hover)',
    ink: 'var(--ui-dark-text-primary)',
    muted: 'var(--ui-dark-text-muted)',
    disabled: 'var(--ui-dark-text-disabled)',
  },
};

const BODY_MD = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-body-md)',
  fontWeight: 'var(--ui-text-body-md-weight)' as never,
  lineHeight: 'var(--ui-text-body-md-leading)',
  letterSpacing: 'var(--ui-text-body-md-tracking)',
};

// Griddy Check and Arrow Up Right.
const CHECK = 'M8.75 18.29c-.32 0-.64-.12-.885-.365l-4.645-4.65 1.06-1.06 4.47 4.47 10.97-10.97 1.06 1.06L9.635 17.92a1.245 1.245 0 0 1-.885.365v.005Z';
const OUT = 'M18.75 4H9.5v1.5h7.94L3.97 18.97l1.06 1.06L18.5 6.56v7.94H20V5.25C20 4.56 19.44 4 18.75 4Z';

export default function ComboboxOption({
  children = 'Johannes Gutenberg',
  isSelected = false,
  isDisabled = false,
  isLink = false,
  state = 'rest',
  scheme = 'light',
}: {
  /** @label Label */
  children?: string;
  isSelected?: boolean;
  isDisabled?: boolean;
  /** The option opens a page. In code it is the item's href. */
  isLink?: boolean;
  /** Paper only. Hover is also the option the arrow keys are on. */
  state?: 'rest' | 'hover';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
}) {
  const c = COLOR[scheme];
  const isChosen = isSelected && !isLink;

  return (
    <div
      layer-name="Combobox option"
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
        ...(state === 'hover' && !isDisabled ? { backgroundColor: c.hover } : {}),
      }}
    >
      <span
        layer-name="Label"
        style={{
          ...BODY_MD,
          flexGrow: 1,
          flexBasis: 0,
          minWidth: 0,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
          color: isDisabled ? c.disabled : c.ink,
          ...(isChosen ? { fontWeight: 'var(--ui-weight-bold)' as never } : {}),
        }}
      >
        {children}
      </span>
      {/* The lane is there with nothing in it, so every label ends at one edge. */}
      <span layer-name="Mark" style={{ display: 'flex', flexShrink: 0, width: 16, height: 16 }}>
        {isLink && (
          <svg layer-name="Link" width="16" height="16" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
            <path d={OUT} style={{ fill: c.muted }} />
          </svg>
        )}
        {isChosen && (
          <svg layer-name="Check" width="16" height="16" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
            <path d={CHECK} style={{ fill: c.ink }} />
          </svg>
        )}
      </span>
    </div>
  );
}
