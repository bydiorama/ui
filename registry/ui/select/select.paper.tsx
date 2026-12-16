// Select as a Paper component: a view of select.tsx (ADR 0034), not distributed.
// Items is a list with commas between, where code takes objects. A disabled
// option is drawn by Select option alone. Open, the panel lies over what is below.
// Not the same: the chevron is centred here, and about 3px higher in code.
// The shadow is --ui-shadow-md, which Paper cannot hold as a token.
import SelectOption from './select-option.paper.tsx';

const COLOR = {
  light: {
    label: 'var(--ui-text-secondary)',
    ink: 'var(--ui-text-primary)',
    muted: 'var(--ui-text-muted)',
    placeholder: 'var(--ui-text-placeholder)',
    disabled: 'var(--ui-text-disabled)',
    danger: 'var(--ui-intent-danger-fg)',
    field: 'var(--ui-bg-field)',
    fieldOff: 'var(--ui-bg-field-disabled)',
    panel: 'var(--ui-bg-surface)',
    edge: 'var(--ui-border-subtle)',
    edgeHover: 'var(--ui-border-default)',
    edgeFocus: 'var(--ui-border-focus)',
    gap: 'var(--ui-bg-base)',
    focus: 'var(--ui-focus-ring-color)',
    shadowFar: 'color-mix(in srgb, var(--ui-text-primary) 14%, transparent)',
    shadowNear: 'color-mix(in srgb, var(--ui-text-primary) 8%, transparent)',
  },
  dark: {
    label: 'var(--ui-dark-text-secondary)',
    ink: 'var(--ui-dark-text-primary)',
    muted: 'var(--ui-dark-text-muted)',
    placeholder: 'var(--ui-dark-text-placeholder)',
    disabled: 'var(--ui-dark-text-disabled)',
    danger: 'var(--ui-dark-intent-danger-fg)',
    field: 'var(--ui-dark-bg-field)',
    fieldOff: 'var(--ui-dark-bg-field-disabled)',
    panel: 'var(--ui-dark-bg-surface)',
    edge: 'var(--ui-dark-border-subtle)',
    edgeHover: 'var(--ui-dark-border-default)',
    edgeFocus: 'var(--ui-dark-border-focus)',
    gap: 'var(--ui-dark-bg-base)',
    focus: 'var(--ui-dark-focus-ring-color)',
    shadowFar: 'color-mix(in srgb, var(--ui-dark-bg-base) 22.4%, transparent)',
    shadowNear: 'color-mix(in srgb, var(--ui-dark-bg-base) 12.8%, transparent)',
  },
};

const LABEL_MD = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-label-md)',
  fontWeight: 'var(--ui-text-label-md-weight)' as never,
  lineHeight: 'var(--ui-text-label-md-leading)',
  letterSpacing: 'var(--ui-text-label-md-tracking)',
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

const SIZE = {
  lg: { height: 'var(--ui-field-lg-height)', gap: 'var(--ui-space-sm)', inset: 'var(--ui-field-lg-inset)', lane: 'calc(1.5px + var(--ui-field-lg-inset))', block: 'var(--ui-space-sm)', text: BODY_MD },
  md: { height: 'var(--ui-field-md-height)', gap: 'var(--ui-space-xs)', inset: 'var(--ui-field-md-inset)', lane: 'calc(1.5px + var(--ui-field-md-inset))', block: 'var(--ui-space-sm)', text: BODY_MD },
  sm: { height: 'var(--ui-field-sm-height)', gap: 'var(--ui-space-xs)', inset: 'var(--ui-field-sm-inset)', lane: 'calc(1.5px + var(--ui-field-sm-inset))', block: 'var(--ui-space-xs)', text: CAPTION },
};

// Griddy Chevron Down.
const DOWN = 'M12 16.54c-.32 0-.64-.12-.885-.365L3.97 9.03l1.06-1.06L12 14.94l6.97-6.97 1.06 1.06-7.145 7.145a1.245 1.245 0 0 1-.885.365Z';

/** "Viewer: Can look, Editor" as options, the part after the colon being the description. */
const options = (text: string) =>
  text
    .split(',')
    .map((part) => part.split(':').map((piece) => piece.trim()))
    .filter(([name]) => name !== '')
    .map(([name = '', description = '']) => ({ name, description }));

export default function Select({
  label = 'Services',
  items = 'Brand concept, Brand development, Brand guidelines, Brand strategy',
  value = 'Brand concept',
  placeholder = 'Select…',
  helperText = '',
  errorText = '',
  size = 'lg',
  isInvalid = false,
  isLabelHidden = false,
  isDisabled = false,
  state = 'rest',
  scheme = 'light',
}: {
  label?: string;
  /** The options, with commas between. A colon starts a description: Viewer: Can look, Editor: Can change. */
  items?: string;
  /** The chosen option. Empty shows the placeholder. */
  value?: string;
  placeholder?: string;
  /** Empty hides it. In code, leave it out. */
  helperText?: string;
  /** Marks the field invalid, above the helper text. Empty hides it. In code, leave it out. */
  errorText?: string;
  size?: 'lg' | 'md' | 'sm';
  /** Only when the message is shown elsewhere. */
  isInvalid?: boolean;
  isLabelHidden?: boolean;
  isDisabled?: boolean;
  /** Paper only. In code this comes from the pointer and keyboard. Open lays the panel over what is below. */
  state?: 'rest' | 'hover' | 'focus' | 'open';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
}) {
  const c = COLOR[scheme];
  const s = SIZE[size];
  const isFocused = state === 'focus' && !isDisabled;

  let edge = c.edge;
  if (isInvalid || errorText !== '') edge = c.danger;
  if (state === 'hover' && !isDisabled) edge = c.edgeHover;
  if (isFocused) edge = c.edgeFocus;

  return (
    <div layer-name="Select" style={{ display: 'flex', flexDirection: 'column', flexShrink: 0, width: '100%', minWidth: 224, gap: 'var(--ui-space-sm)' }}>
      {!isLabelHidden && (
        <span layer-name="Label" style={{ ...LABEL_MD, paddingInline: s.lane, color: c.label }}>
          {label}
        </span>
      )}
      <div layer-name="Anchor" style={{ position: 'relative', display: 'flex', width: '100%' }}>
        <div
          layer-name="Trigger"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            boxSizing: 'border-box',
            width: '100%',
            height: s.height,
            gap: s.gap,
            paddingInline: s.inset,
            paddingBlock: s.block,
            border: '1.5px solid ' + edge,
            borderRadius: 'var(--ui-radius-md)',
            backgroundColor: isDisabled ? c.fieldOff : c.field,
            ...(isFocused ? { boxShadow: '0 0 0 2px ' + c.gap + ', 0 0 0 4px ' + c.focus } : {}),
          }}
        >
          <span layer-name="Value" style={{ ...s.text, flexGrow: 1, flexBasis: 0, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: value === '' ? c.placeholder : isDisabled ? c.disabled : c.ink }}>
            {value === '' ? placeholder : value}
          </span>
          <svg layer-name="Chevron" width="16" height="16" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
            <path d={DOWN} style={{ fill: c.muted }} />
          </svg>
        </div>
        {state === 'open' && !isDisabled && (
          <div
            layer-name="Panel"
            style={{
              position: 'absolute',
              top: 'calc(100% + 8px)',
              left: 0,
              zIndex: 1,
              display: 'flex',
              flexDirection: 'column',
              boxSizing: 'border-box',
              width: 'max-content',
              minWidth: '100%',
              padding: 'var(--ui-space-xs)',
              border: '1px solid ' + c.edge,
              borderRadius: 'var(--ui-radius-md)',
              backgroundColor: c.panel,
              boxShadow: '0 1px 3px ' + c.shadowFar + ', 0 0.5px 1.5px ' + c.shadowNear,
            }}
          >
            {options(items).map((option) => (
              <SelectOption key={option.name} scheme={scheme} description={option.description} isSelected={option.name === value}>
                {option.name}
              </SelectOption>
            ))}
          </div>
        )}
      </div>
      {errorText !== '' && (
        <span layer-name="Error" style={{ ...CAPTION, paddingInline: s.lane, color: c.danger }}>
          {errorText}
        </span>
      )}
      {helperText !== '' && (
        <span layer-name="Helper" style={{ ...CAPTION, paddingInline: s.lane, color: c.muted }}>
          {helperText}
        </span>
      )}
    </div>
  );
}
