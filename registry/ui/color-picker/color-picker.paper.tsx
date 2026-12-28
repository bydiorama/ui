// ColorPicker as a Paper component: a view of color-picker.tsx (ADR 0034), not
// distributed. Swatches are colours alone, where code names each one. Open, the
// panel lies over what is below the field, as it does in code.
// The shadow is --ui-shadow-md, which Paper cannot hold as a token.
import Button from '../button/button.paper.tsx';
import Input from '../input/input.paper.tsx';
import ColorPickerArea from './color-picker-area.paper.tsx';
import ColorPickerSwatch from './color-picker-swatch.paper.tsx';
import ColorPickerTrack from './color-picker-track.paper.tsx';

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
    raised: 'var(--ui-bg-elevated)',
    sunken: 'var(--ui-bg-sunken)',
    base: 'var(--ui-bg-base)',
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
    raised: 'var(--ui-dark-bg-elevated)',
    sunken: 'var(--ui-dark-bg-sunken)',
    base: 'var(--ui-dark-bg-base)',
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
const LABEL_SM = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-label-sm)',
  fontWeight: 'var(--ui-text-label-sm-weight)' as never,
  lineHeight: 'var(--ui-text-label-sm-leading)',
  letterSpacing: 'var(--ui-text-label-sm-tracking)',
};

const SIZE = {
  lg: { height: 'var(--ui-field-lg-height)', gap: 'var(--ui-space-sm)', inset: 'var(--ui-field-lg-inset)', lane: 'calc(1.5px + var(--ui-field-lg-inset))', block: 'var(--ui-space-sm)', text: BODY_MD, chip: 20, start: 0, swatch: 24 },
  md: { height: 'var(--ui-field-md-height)', gap: 'var(--ui-space-xs)', inset: 'var(--ui-field-md-inset)', lane: 'calc(1.5px + var(--ui-field-md-inset))', block: 'var(--ui-space-sm)', text: BODY_MD, chip: 20, start: 'var(--ui-space-xs)', swatch: 20 },
  sm: { height: 'var(--ui-field-sm-height)', gap: 'var(--ui-space-xs)', inset: 'var(--ui-field-sm-inset)', lane: 'calc(1.5px + var(--ui-field-sm-inset))', block: 'var(--ui-space-xs)', text: CAPTION, chip: 16, start: 'var(--ui-space-xs)', swatch: 16 },
};

// Griddy Chevron Up and Down.
const UP = 'M18.97 16.03 12 9.06l-6.97 6.97-1.06-1.06 7.145-7.145a1.258 1.258 0 0 1 1.77 0l7.145 7.145-1.06 1.06Z';
const DOWN = 'M12 16.54c-.32 0-.64-.12-.885-.365L3.97 9.03l1.06-1.06L12 14.94l6.97-6.97 1.06 1.06-7.145 7.145a1.245 1.245 0 0 1-.885.365Z';

/** Any hex as eight capital digits, the last two its opacity. Empty when it is not a hex. */
const clean = (text: string) => {
  const raw = text.trim().replace('#', '');
  const long = raw.length < 5 ? raw.split('').map((digit) => digit + digit).join('') : raw;
  if (!/^([0-9a-f]{6}|[0-9a-f]{8})$/i.test(long)) return '';
  return (long.length === 6 ? long + 'FF' : long).toUpperCase();
};

/** Squares of 8px, every other one, as one path. Paper draws no tiled gradient. */
const checker = (width: number, height: number) => {
  let path = '';
  for (let y = 0; y < height; y += 8) for (let x = y % 16 === 0 ? 8 : 0; x < width; x += 16) path += 'M' + x + ' ' + y + 'h8v8h-8Z';
  return path;
};

export default function ColorPicker({
  label = 'Accent colour',
  value = '#1B6C84', // data: the sample colour
  placeholder = 'Pick a colour',
  helperText = '',
  errorText = '',
  variant = 'field',
  size = 'lg',
  isOpen = false,
  hasAlpha = false,
  isPaletteOnly = false,
  swatchesLabel = 'Swatches',
  isInvalid = false,
  isLabelHidden = false,
  isDisabled = false,
  state = 'rest',
  scheme = 'light',
  swatches = [],
}: {
  label?: string;
  /** The colour, as #1B6C84, or #1B6C8480 with Has alpha. Empty shows the placeholder. */
  value?: string;
  placeholder?: string;
  /** Empty hides it. In code, leave it out. */
  helperText?: string;
  /** Marks the field invalid, above the helper text. Empty hides it. In code, leave it out. */
  errorText?: string;
  /** Swatch is a small button for a toolbar. It shows no label. */
  variant?: 'field' | 'swatch';
  size?: 'lg' | 'md' | 'sm';
  /** Lays the panel over what is below the field. */
  isOpen?: boolean;
  /** Adds the opacity track and field. */
  hasAlpha?: boolean;
  /** Leaves only the swatches in the panel. */
  isPaletteOnly?: boolean;
  swatchesLabel?: string;
  /** Only when the message is shown elsewhere. */
  isInvalid?: boolean;
  isLabelHidden?: boolean;
  isDisabled?: boolean;
  /** Paper only. In code this comes from the pointer and keyboard. */
  state?: 'rest' | 'hover' | 'focus';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
  /**
   * The preset colours.
   * @control color
   */
  swatches?: string[];
}) {
  const c = COLOR[scheme];
  const s = SIZE[size];
  const digits = clean(value);
  const display = digits === '' ? '' : '#' + (hasAlpha ? digits : digits.slice(0, 6));
  // An empty picker opens on white.
  const shown = digits === '' ? 'FFFFFFFF' : hasAlpha ? digits : digits.slice(0, 6) + 'FF';
  const isFocused = state === 'focus' && !isDisabled;
  const isWrong = isInvalid || errorText !== '';
  // The label and the messages start where the field's content does. A swatch has no text to line up with.
  const lane = variant === 'field' ? s.lane : 'var(--ui-space-sm)';

  let edge = c.edge;
  if (isOpen || (state === 'hover' && !isDisabled)) edge = c.edgeHover;
  if (isWrong) edge = c.danger;
  if (isFocused) edge = c.edgeFocus;

  const chipSize = variant === 'swatch' ? s.swatch : s.chip;
  const chip = (
    <span layer-name="Chip" style={{ position: 'relative', display: 'flex', flexShrink: 0, width: chipSize, height: chipSize, overflow: 'hidden', borderRadius: 'var(--ui-radius-sm)', backgroundColor: display === '' ? c.sunken : c.base }}>
      {display !== '' && hasAlpha && (
        <svg layer-name="Checker" width={chipSize} height={chipSize} viewBox={'0 0 ' + chipSize + ' ' + chipSize} style={{ flexShrink: 0 }}>
          <path d={checker(chipSize, chipSize)} style={{ fill: c.edge }} />
        </svg>
      )}
      {display !== '' && (
        <span layer-name="Colour" style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, borderRadius: 'var(--ui-radius-sm)', backgroundColor: display, boxShadow: 'inset 0 0 0 1px ' + c.edgeHover }} />
      )}
    </span>
  );

  return (
    <div layer-name="Color picker" style={{ display: 'flex', flexDirection: 'column', flexShrink: 0, gap: 'var(--ui-space-sm)', ...(variant === 'field' ? { width: '100%', minWidth: 224 } : {}) }}>
      {!isLabelHidden && variant === 'field' && (
        <span layer-name="Label" style={{ ...LABEL_MD, paddingInline: lane, color: c.label }}>
          {label}
        </span>
      )}
      <div layer-name="Anchor" style={{ position: 'relative', display: 'flex', width: '100%' }}>
        {variant === 'swatch' ? (
          <Button variant="secondary" size={size} isIconOnly isDisabled={isDisabled} state={state} scheme={scheme} icon={chip} />
        ) : (
          <div
            layer-name="Trigger"
            style={{
              display: 'flex',
              alignItems: 'center',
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
            {chip}
            <span
              layer-name="Value"
              style={{
                ...s.text,
                flexGrow: 1,
                flexBasis: 0,
                minWidth: 0,
                paddingLeft: s.start,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                fontVariantNumeric: 'tabular-nums',
                fontWeight: (display === '' ? 'var(--ui-weight-regular)' : 'var(--ui-weight-medium)') as never,
                letterSpacing: display === '' ? 'var(--ui-tracking-normal)' : 'var(--ui-tracking-tight)',
                color: display === '' ? c.placeholder : isDisabled ? c.disabled : c.ink,
              }}
            >
              {display === '' ? placeholder : display}
            </span>
            <svg layer-name="Chevron" width="16" height="16" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
              <path d={isOpen ? UP : DOWN} style={{ fill: isDisabled ? c.disabled : c.muted }} />
            </svg>
          </div>
        )}
        {isOpen && (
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
              width: 320,
              gap: 'var(--ui-space-md)',
              padding: 'var(--ui-space-lg)',
              border: '1px solid ' + c.edge,
              borderRadius: 'var(--ui-radius-lg)',
              backgroundColor: c.raised,
              boxShadow: '0 1px 3px ' + c.shadowFar + ', 0 0.5px 1.5px ' + c.shadowNear,
            }}
          >
            {!isPaletteOnly && <ColorPickerArea scheme={scheme} value={'#' + shown} />}
            {!isPaletteOnly && <ColorPickerTrack scheme={scheme} kind="hue" value={'#' + shown} />}
            {!isPaletteOnly && hasAlpha && <ColorPickerTrack scheme={scheme} kind="opacity" value={'#' + shown} />}
            {!isPaletteOnly && (
              <div layer-name="Fields" style={{ display: 'flex', width: '100%', gap: 'var(--ui-space-sm)' }}>
                <div layer-name="Hex" style={{ display: 'flex', flexGrow: 1, flexBasis: 0, minWidth: 0 }}>
                  <Input label="Hex" isLabelHidden size="sm" surface="chrome" scheme={scheme} value={'#' + shown.slice(0, 6)} />
                </div>
                {hasAlpha && (
                  <div layer-name="Opacity" style={{ display: 'flex', flexShrink: 0, width: 64 }}>
                    <Input label="Opacity" isLabelHidden size="sm" surface="chrome" scheme={scheme} value={Math.round((parseInt(shown.slice(6), 16) / 255) * 100) + '%'} />
                  </div>
                )}
              </div>
            )}
            {swatches.length > 0 && (
              <div layer-name="Swatches" style={{ display: 'flex', flexDirection: 'column', width: '100%', gap: 'var(--ui-space-sm)', paddingTop: isPaletteOnly ? 0 : 'var(--ui-space-xs)' }}>
                <span layer-name="Swatches label" style={{ ...LABEL_SM, color: c.muted }}>
                  {swatchesLabel}
                </span>
                <div layer-name="Swatch row" style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--ui-space-sm)' }}>
                  {swatches.map((swatch) => (
                    <ColorPickerSwatch key={swatch} scheme={scheme} value={swatch} isSelected={digits !== '' && clean(swatch) === clean(display)} />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
      {errorText !== '' && (
        <span layer-name="Error" style={{ ...CAPTION, paddingInline: lane, color: c.danger }}>
          {errorText}
        </span>
      )}
      {helperText !== '' && (
        <span layer-name="Helper" style={{ ...CAPTION, paddingInline: lane, color: c.muted }}>
          {helperText}
        </span>
      )}
    </div>
  );
}
