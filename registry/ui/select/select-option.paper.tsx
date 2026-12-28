// One option of a Select as a Paper component: a view of select.tsx (ADR 0034),
// not distributed. Select draws these from its items.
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
const CAPTION = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-caption)',
  fontWeight: 'var(--ui-text-caption-weight)' as never,
  lineHeight: 'var(--ui-text-caption-leading)',
  letterSpacing: 'var(--ui-text-caption-tracking)',
};

// Griddy Check.
const CHECK = 'M8.75 18.29c-.32 0-.64-.12-.885-.365l-4.645-4.65 1.06-1.06 4.47 4.47 10.97-10.97 1.06 1.06L9.635 17.92a1.245 1.245 0 0 1-.885.365v.005Z';

export default function SelectOption({
  children = 'Brand strategy',
  description = '',
  isSelected = false,
  isDisabled = false,
  state = 'rest',
  scheme = 'light',
}: {
  /** @label Label */
  children?: string;
  /** A second line. Empty hides it. */
  description?: string;
  isSelected?: boolean;
  isDisabled?: boolean;
  /** Paper only. Hover is also the option the arrow keys are on. */
  state?: 'rest' | 'hover';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
}) {
  const c = COLOR[scheme];
  const ink = isDisabled ? c.disabled : c.ink;

  return (
    <div
      layer-name="Select option"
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
        ...(state === 'hover' ? { backgroundColor: c.hover } : {}),
      }}
    >
      <div layer-name="Text" style={{ display: 'flex', flexDirection: 'column', flexGrow: 1, flexBasis: 0, minWidth: 0, gap: 'var(--ui-space-xs)' }}>
        <span
          layer-name="Label"
          style={{ ...BODY_MD, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: ink, ...(isSelected ? { fontWeight: 'var(--ui-weight-bold)' as never } : {}) }}
        >
          {children}
        </span>
        {description !== '' && (
          <span layer-name="Description" style={{ ...CAPTION, color: isDisabled ? c.disabled : c.muted }}>
            {description}
          </span>
        )}
      </div>
      {isSelected && (
        <svg layer-name="Check" width="16" height="16" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
          <path d={CHECK} style={{ fill: c.ink }} />
        </svg>
      )}
    </div>
  );
}
