// Input as a Paper component: a view of input.tsx (ADR 0034), not distributed.
// The field's corner and end inset follow a Button at its end. Code sees the
// Button; here hasEndButton says it is there.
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
  lg: {
    height: 'var(--ui-field-lg-height)',
    gap: 'var(--ui-space-sm)',
    block: 'var(--ui-space-sm)',
    text: BODY_MD,
    inset: { brand: 'calc(var(--ui-field-lg-inset) + var(--ui-field-shape-inset))', soft: 'var(--ui-field-lg-inset)', full: 'calc(var(--ui-field-lg-inset) + var(--ui-space-xs))' },
    lane: {
      brand: 'calc(1.5px + var(--ui-field-lg-inset) + var(--ui-field-shape-inset))',
      soft: 'calc(1.5px + var(--ui-field-lg-inset))',
      full: 'calc(1.5px + var(--ui-field-lg-inset) + var(--ui-space-xs))',
    },
    // Around a Button: its corner plus the gap, and the same gap at the end as above it.
    // Halved with * 0.5, as Paper reads a slash in a radius as two radii.
    wrap: {
      brand: 'calc(var(--ui-control-radius-md) + (var(--ui-field-lg-height) - var(--ui-control-md-height)) * 0.5)',
      soft: 'calc(var(--ui-radius-md) + (var(--ui-field-lg-height) - var(--ui-control-md-height)) * 0.5)',
      full: 'var(--ui-radius-full)',
    },
    end: 'calc((var(--ui-field-lg-height) - var(--ui-control-md-height)) / 2 - 1.5px)',
  },
  md: {
    height: 'var(--ui-field-md-height)',
    gap: 'var(--ui-space-xs)',
    block: 'var(--ui-space-sm)',
    text: BODY_MD,
    inset: { brand: 'calc(var(--ui-field-md-inset) + var(--ui-field-shape-inset))', soft: 'var(--ui-field-md-inset)', full: 'calc(var(--ui-field-md-inset) + var(--ui-space-xs))' },
    lane: {
      brand: 'calc(1.5px + var(--ui-field-md-inset) + var(--ui-field-shape-inset))',
      soft: 'calc(1.5px + var(--ui-field-md-inset))',
      full: 'calc(1.5px + var(--ui-field-md-inset) + var(--ui-space-xs))',
    },
    wrap: {
      brand: 'calc(var(--ui-control-radius-sm) + (var(--ui-field-md-height) - var(--ui-control-sm-height)) * 0.5)',
      soft: 'calc(var(--ui-radius-sm) + (var(--ui-field-md-height) - var(--ui-control-sm-height)) * 0.5)',
      full: 'var(--ui-radius-full)',
    },
    end: 'calc((var(--ui-field-md-height) - var(--ui-control-sm-height)) / 2 - 1.5px)',
  },
  sm: {
    height: 'var(--ui-field-sm-height)',
    gap: 'var(--ui-space-xs)',
    block: 'var(--ui-space-xs)',
    text: CAPTION,
    inset: { brand: 'calc(var(--ui-field-sm-inset) + var(--ui-field-shape-inset))', soft: 'var(--ui-field-sm-inset)', full: 'calc(var(--ui-field-sm-inset) + var(--ui-space-xs))' },
    lane: {
      brand: 'calc(1.5px + var(--ui-field-sm-inset) + var(--ui-field-shape-inset))',
      soft: 'calc(1.5px + var(--ui-field-sm-inset))',
      full: 'calc(1.5px + var(--ui-field-sm-inset) + var(--ui-space-xs))',
    },
    wrap: {
      brand: 'calc(var(--ui-control-radius-sm) + (var(--ui-field-sm-height) - var(--ui-control-sm-height)) * 0.5)',
      soft: 'calc(var(--ui-radius-sm) + (var(--ui-field-sm-height) - var(--ui-control-sm-height)) * 0.5)',
      full: 'var(--ui-radius-full)',
    },
    end: 'calc((var(--ui-field-sm-height) - var(--ui-control-sm-height)) / 2 - 1.5px)',
  },
};
const RADIUS = { brand: 'var(--ui-control-radius-md)', soft: 'var(--ui-radius-md)', full: 'var(--ui-radius-full)' };

export default function Input({
  label = 'Company name',
  value = '',
  placeholder = 'Company name',
  helperText = '',
  errorText = '',
  size = 'lg',
  shape = 'brand',
  surface = 'page',
  isRequired = false,
  isInvalid = false,
  isLabelHidden = false,
  isDisabled = false,
  hasEndButton = false,
  state = 'rest',
  scheme = 'light',
  icon,
  iconEnd,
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
  /** Brand uses the theme's control corners. In code, leave shape out for it. */
  shape?: 'brand' | 'soft' | 'full';
  /** Chrome is a field inside a panel or a sheet. */
  surface?: 'page' | 'chrome';
  isRequired?: boolean;
  /** Only when the message is shown elsewhere. */
  isInvalid?: boolean;
  isLabelHidden?: boolean;
  isDisabled?: boolean;
  /** Set it when Icon end holds a Button: md in a large field, sm in the others. Code sees the Button itself. */
  hasEndButton?: boolean;
  /** Paper only. In code this comes from the pointer and keyboard. */
  state?: 'rest' | 'hover' | 'focus';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
  icon?: JSX.Element;
  iconEnd?: JSX.Element;
}) {
  const c = COLOR[scheme];
  const s = SIZE[size];
  const LANE = s.lane[shape];
  const isFocused = state === 'focus' && !isDisabled;
  const fill = surface === 'chrome' ? (isDisabled ? c.chromeOff : c.chrome) : isDisabled ? c.fieldOff : c.field;

  let edge = c.edge;
  if (state === 'hover' && !isDisabled) edge = c.edgeHover;
  if (isInvalid || errorText !== '') edge = c.danger;
  if (isFocused) edge = c.edgeFocus;

  return (
    <div layer-name="Input" style={{ display: 'flex', flexDirection: 'column', flexShrink: 0, width: '100%', gap: 'var(--ui-space-sm)' }}>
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
          alignItems: 'center',
          flexShrink: 0,
          boxSizing: 'border-box',
          width: '100%',
          height: s.height,
          gap: s.gap,
          paddingLeft: s.inset[shape],
          paddingRight: hasEndButton ? s.end : s.inset[shape],
          paddingBlock: s.block,
          overflow: 'hidden',
          border: '1.5px solid ' + edge,
          borderRadius: hasEndButton ? s.wrap[shape] : RADIUS[shape],
          backgroundColor: fill,
          ...(isFocused ? { boxShadow: '0 0 0 2px ' + c.gap + ', 0 0 0 4px ' + c.focus } : {}),
        }}
      >
        {icon}
        <span
          layer-name="Value"
          style={{
            ...s.text,
            flexGrow: 1,
            flexBasis: 0,
            minWidth: 0,
            overflow: 'hidden',
            whiteSpace: 'nowrap',
            fontWeight: 'var(--ui-weight-medium)' as never,
            color: value === '' ? c.placeholder : isDisabled ? c.disabled : c.ink,
          }}
        >
          {value === '' ? placeholder : value}
        </span>
        {iconEnd}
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
