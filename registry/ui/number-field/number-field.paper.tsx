// NumberField as a Paper component: a view of number-field.tsx (ADR 0034), not distributed.
// The value is the text the field shows, already formatted; code formats a number.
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
    face: 'var(--ui-bg-elevated)',
    faceOff: 'var(--ui-bg-sunken)',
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
    face: 'var(--ui-dark-bg-elevated)',
    faceOff: 'var(--ui-dark-bg-sunken)',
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

// Each stepper cell is a square of the field's inside: its height less the 1.5px edge twice.
const SIZE = {
  lg: { height: 'var(--ui-field-lg-height)', cell: 'calc(var(--ui-field-lg-height) - 3px)', text: BODY_MD, lane: 'calc(1.5px + var(--ui-field-lg-inset))' },
  md: { height: 'var(--ui-field-md-height)', cell: 'calc(var(--ui-field-md-height) - 3px)', text: BODY_MD, lane: 'calc(1.5px + var(--ui-field-md-inset))' },
  sm: { height: 'var(--ui-field-sm-height)', cell: 'calc(var(--ui-field-sm-height) - 3px)', text: CAPTION, lane: 'calc(1.5px + var(--ui-field-sm-inset))' },
};

// Griddy Minus and Plus.
const MINUS = 'M20 11.25H4v1.5h16v-1.5Z';
const PLUS = 'M20 11.25h-7.25V4h-1.5v7.25H4v1.5h7.25V20h1.5v-7.25H20v-1.5Z';

export default function NumberField({
  label = 'Guests',
  value = '1',
  placeholder = '',
  min = '',
  max = '',
  helperText = '',
  errorText = '',
  size = 'lg',
  surface = 'page',
  isRequired = false,
  isInvalid = false,
  isLabelHidden = false,
  isDisabled = false,
  isReadOnly = false,
  state = 'rest',
  scheme = 'light',
}: {
  label?: string;
  /** The value as the field shows it, such as 1,200 or $12.50. Empty shows the placeholder. In code this is a number. */
  value?: string;
  placeholder?: string;
  /** The lowest value, such as 0. The minus turns off when the value is a plain number at or below it. Empty is no bound. */
  min?: string;
  /** The highest value. The plus turns off at it. Empty is no bound. */
  max?: string;
  /** Empty hides it. In code, leave it out. */
  helperText?: string;
  /** Marks the field invalid, above the helper text. Empty hides it. In code, leave it out. */
  errorText?: string;
  size?: 'lg' | 'md' | 'sm';
  /** Chrome is a field inside a panel or a sheet. */
  surface?: 'page' | 'chrome';
  isRequired?: boolean;
  /** Only when the message is shown elsewhere. */
  isInvalid?: boolean;
  isLabelHidden?: boolean;
  isDisabled?: boolean;
  /** The value can be selected but not changed; both buttons are drawn off. */
  isReadOnly?: boolean;
  /** Paper only. In code this comes from the pointer and keyboard. Hover is the pointer over the field. */
  state?: 'rest' | 'hover' | 'focus';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
}) {
  const c = COLOR[scheme];
  const s = SIZE[size];
  const isFocused = state === 'focus' && !isDisabled;
  const fill = surface === 'chrome' ? (isDisabled ? c.chromeOff : c.chrome) : isDisabled ? c.fieldOff : c.field;

  let edge = c.edge;
  if (state === 'hover' && !isDisabled) edge = c.edgeHover;
  if (isInvalid || errorText !== '') edge = c.danger;
  if (isFocused) edge = c.edgeFocus;

  const number = value.trim() === '' ? Number.NaN : Number(value);
  const isAtMin = min.trim() !== '' && number <= Number(min);
  const isAtMax = max.trim() !== '' && number >= Number(max);

  const stepper = (name: string, path: string, isOff: boolean) => (
    <div layer-name={name} style={{ display: 'flex', flexShrink: 0, boxSizing: 'border-box', width: s.cell, padding: '2px' }}>
      <div
        layer-name="Face"
        style={{
          display: 'flex',
          flexGrow: 1,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: 'calc(var(--ui-radius-md) - 3.5px)',
          backgroundColor: isOff ? c.faceOff : c.face,
        }}
      >
        <svg layer-name={name === 'Decrement' ? 'Minus' : 'Plus'} width="16" height="16" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
          <path d={path} style={{ fill: isOff ? c.disabled : c.label }} />
        </svg>
      </div>
    </div>
  );

  return (
    <div layer-name="Number Field" style={{ display: 'flex', flexDirection: 'column', flexShrink: 0, width: '100%', gap: 'var(--ui-space-sm)' }}>
      {!isLabelHidden && (
        <span layer-name="Label" style={{ ...LABEL_MD, paddingInline: s.lane, color: c.label }}>
          {label}
          {isRequired && <span layer-name="Required" style={{ color: c.danger }}>{' *'}</span>}
        </span>
      )}
      <div
        layer-name="Control"
        style={{
          display: 'flex',
          alignItems: 'stretch',
          flexShrink: 0,
          boxSizing: 'border-box',
          width: '100%',
          height: s.height,
          overflow: 'hidden',
          border: '1.5px solid ' + edge,
          borderRadius: 'var(--ui-radius-md)',
          backgroundColor: fill,
          ...(isFocused ? { boxShadow: '0 0 0 2px ' + c.gap + ', 0 0 0 4px ' + c.focus } : {}),
        }}
      >
        {stepper('Decrement', MINUS, isDisabled || isReadOnly || isAtMin)}
        <span
          layer-name="Value"
          style={{
            ...s.text,
            alignSelf: 'center',
            flexGrow: 1,
            flexBasis: 0,
            minWidth: 0,
            overflow: 'hidden',
            whiteSpace: 'nowrap',
            textAlign: 'center',
            fontVariantNumeric: 'tabular-nums',
            fontWeight: 'var(--ui-weight-medium)' as never,
            color: value === '' ? c.placeholder : isDisabled ? c.disabled : c.ink,
          }}
        >
          {value === '' ? placeholder : value}
        </span>
        {stepper('Increment', PLUS, isDisabled || isReadOnly || isAtMax)}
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
