// Textarea as a Paper component: a view of textarea.tsx (ADR 0034), not
// distributed. The resize grip is the browser's own drawing, so it is not here.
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
    chrome: 'var(--ui-bg-field-chrome)',
    chromeOff: 'var(--ui-bg-field-chrome-disabled)',
    edge: 'var(--ui-border-subtle)',
    edgeHover: 'var(--ui-border-default)',
    edgeFocus: 'var(--ui-border-focus)',
    gap: 'var(--ui-bg-base)',
    focus: 'var(--ui-focus-ring-color)',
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
    chrome: 'var(--ui-dark-bg-field-chrome)',
    chromeOff: 'var(--ui-dark-bg-field-chrome-disabled)',
    edge: 'var(--ui-dark-border-subtle)',
    edgeHover: 'var(--ui-dark-border-default)',
    edgeFocus: 'var(--ui-dark-border-focus)',
    gap: 'var(--ui-dark-bg-base)',
    focus: 'var(--ui-dark-focus-ring-color)',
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
  lg: { inset: 'var(--ui-field-lg-inset)', lane: 'calc(1.5px + var(--ui-field-lg-inset))', block: 'var(--ui-space-sm)', text: BODY_MD, font: 'var(--ui-text-body-md)' },
  md: { inset: 'var(--ui-field-md-inset)', lane: 'calc(1.5px + var(--ui-field-md-inset))', block: 'var(--ui-space-sm)', text: BODY_MD, font: 'var(--ui-text-body-md)' },
  sm: { inset: 'var(--ui-field-sm-inset)', lane: 'calc(1.5px + var(--ui-field-sm-inset))', block: 'var(--ui-space-xs)', text: CAPTION, font: 'var(--ui-text-caption)' },
};

export default function Textarea({
  label = 'Message',
  value = '',
  placeholder = 'Your message',
  helperText = '',
  errorText = '',
  size = 'lg',
  rows = 6,
  surface = 'page',
  isRequired = false,
  isInvalid = false,
  isLabelHidden = false,
  isDisabled = false,
  state = 'rest',
  scheme = 'light',
}: {
  label?: string;
  /** Empty shows the placeholder. */
  value?: string;
  placeholder?: string;
  /** Empty hides it. In code, leave it out. */
  helperText?: string;
  /** Marks the field invalid, above the helper text. Empty hides it. In code, leave it out. */
  errorText?: string;
  size?: 'lg' | 'md' | 'sm';
  /**
   * Lines of text the field is tall.
   * @min 1
   */
  rows?: number;
  /** Chrome is a field inside a panel or a sheet. */
  surface?: 'page' | 'chrome';
  isRequired?: boolean;
  /** Only when the message is shown elsewhere. */
  isInvalid?: boolean;
  isLabelHidden?: boolean;
  isDisabled?: boolean;
  /** Paper only. In code this comes from the pointer and keyboard. */
  state?: 'rest' | 'hover' | 'focus';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
}) {
  const c = COLOR[scheme];
  const s = SIZE[size];
  const LANE = s.lane;
  const isFocused = state === 'focus' && !isDisabled;
  const fill = surface === 'chrome' ? (isDisabled ? c.chromeOff : c.chrome) : isDisabled ? c.fieldOff : c.field;

  let edge = c.edge;
  if (state === 'hover' && !isDisabled) edge = c.edgeHover;
  if (isInvalid || errorText !== '') edge = c.danger;
  if (isFocused) edge = c.edgeFocus;

  return (
    <div layer-name="Textarea" style={{ display: 'flex', flexDirection: 'column', flexShrink: 0, width: '100%', gap: 'var(--ui-space-sm)' }}>
      {!isLabelHidden && (
        <span layer-name="Label" style={{ ...LABEL_MD, paddingInline: LANE, color: c.label }}>
          {label}
          {isRequired && <span layer-name="Required" style={{ color: c.danger }}>{' *'}</span>}
        </span>
      )}
      <div
        layer-name="Control"
        style={{
          display: 'flex',
          flexShrink: 0,
          boxSizing: 'border-box',
          width: '100%',
          overflow: 'hidden',
          border: '1.5px solid ' + edge,
          borderRadius: 'var(--ui-radius-md)',
          backgroundColor: fill,
          ...(isFocused ? { boxShadow: '0 0 0 2px ' + c.gap + ', 0 0 0 4px ' + c.focus } : {}),
        }}
      >
        <span
          layer-name="Value"
          style={{
            ...s.text,
            boxSizing: 'border-box',
            width: '100%',
            // 1.3 is the snug line below, written as a number so it can be multiplied.
            height: 'calc(' + String(rows * 1.3) + ' * ' + s.font + ' + 2 * ' + s.block + ')',
            paddingInline: s.inset,
            paddingBlock: s.block,
            overflow: 'hidden',
            lineHeight: 'var(--ui-leading-snug)',
            whiteSpace: 'pre-wrap',
            color: value === '' ? c.placeholder : isDisabled ? c.disabled : c.ink,
          }}
        >
          {value === '' ? placeholder : value}
        </span>
      </div>
      {errorText !== '' && (
        <span layer-name="Error" style={{ ...CAPTION, paddingInline: LANE, color: c.danger }}>
          {errorText}
        </span>
      )}
      {helperText !== '' && (
        <span layer-name="Helper" style={{ ...CAPTION, paddingInline: LANE, color: c.muted }}>
          {helperText}
        </span>
      )}
    </div>
  );
}
