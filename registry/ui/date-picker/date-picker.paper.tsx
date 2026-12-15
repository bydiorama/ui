// DatePicker as a Paper component: a view of date-picker.tsx (ADR 0034), not
// distributed. Dates are written 2026-08-03 and months 2026-08, where code takes
// a Date, and are shown in English; in code they follow the reader's language.
// Open, the calendar lies over what is below the field, as it does in code.
// Not the same: the chevron is centred here, and about 3px higher in code.
import Calendar from '../calendar/calendar.paper.tsx';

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

// The label and the messages start where the field's text does.
const LANE = 'calc(1.5px + var(--ui-field-lg-inset))';

// Griddy Chevron Up and Down.
const UP = 'M18.97 16.03 12 9.06l-6.97 6.97-1.06-1.06 7.145-7.145a1.258 1.258 0 0 1 1.77 0l7.145 7.145-1.06 1.06Z';
const DOWN = 'M12 16.54c-.32 0-.64-.12-.885-.365L3.97 9.03l1.06-1.06L12 14.94l6.97-6.97 1.06 1.06-7.145 7.145a1.245 1.245 0 0 1-.885.365Z';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export default function DatePicker({
  label = 'Deadline',
  value = '2026-08-03',
  placeholder = 'Pick a date',
  helperText = '',
  errorText = '',
  isInvalid = false,
  isLabelHidden = false,
  isDisabled = false,
  isOpen = false,
  month = '2026-08',
  today = '2026-08-02',
  isDateDisabled = '',
  weekStartsOn = 0,
  state = 'rest',
  scheme = 'light',
}: {
  label?: string;
  /** The chosen date, as 2026-08-03. Empty shows the placeholder. */
  value?: string;
  placeholder?: string;
  /** Empty hides it. In code, leave it out. */
  helperText?: string;
  /** Marks the field invalid, above the helper text. Empty hides it. In code, leave it out. */
  errorText?: string;
  /** Only when the message is shown elsewhere. */
  isInvalid?: boolean;
  isLabelHidden?: boolean;
  isDisabled?: boolean;
  /** Lays the calendar over what is below the field. */
  isOpen?: boolean;
  /** The month the calendar shows, as 2026-08. */
  month?: string;
  /** Outlined in the calendar, as 2026-08-02. */
  today?: string;
  /** Days of this month that cannot be chosen, as 8,9,15. In code this is a function. */
  isDateDisabled?: string;
  /** 0 is Sunday and 1 is Monday. */
  weekStartsOn?: 0 | 1;
  /** Paper only. Hover and focus are the field's. Months and years open that list in the calendar. */
  state?: 'rest' | 'hover' | 'focus' | 'months' | 'years';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
}) {
  const c = COLOR[scheme];
  const [year = '', monthNumber = '', day = ''] = value.split('-');
  const display = value && MONTHS[Number(monthNumber) - 1] + ' ' + String(Number(day)) + ', ' + year;
  const isFocused = state === 'focus' && !isDisabled;

  let edge = c.edge;
  if (isInvalid || errorText !== '') edge = c.danger;
  if (state === 'hover' && !isDisabled) edge = c.edgeHover;
  if (isFocused) edge = c.edgeFocus;

  return (
    <div layer-name="Date picker" style={{ display: 'flex', flexDirection: 'column', flexShrink: 0, width: '100%', minWidth: 224, gap: 'var(--ui-space-sm)' }}>
      {!isLabelHidden && (
        <span layer-name="Label" style={{ ...LABEL_MD, paddingInline: LANE, color: c.label }}>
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
            height: 'var(--ui-field-lg-height)',
            gap: 'var(--ui-space-sm)',
            paddingInline: 'var(--ui-field-lg-inset)',
            paddingBlock: 'var(--ui-space-sm)',
            border: '1.5px solid ' + edge,
            borderRadius: 'var(--ui-radius-md)',
            backgroundColor: isDisabled ? c.fieldOff : c.field,
            ...(isFocused ? { boxShadow: '0 0 0 2px ' + c.gap + ', 0 0 0 4px ' + c.focus } : {}),
          }}
        >
          <span
            layer-name="Value"
            style={{ ...BODY_MD, flexGrow: 1, flexBasis: 0, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: !display ? c.placeholder : isDisabled ? c.disabled : c.ink }}
          >
            {display || placeholder}
          </span>
          <svg layer-name="Chevron" width="16" height="16" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
            <path d={isOpen ? UP : DOWN} style={{ fill: c.muted }} />
          </svg>
        </div>
        {isOpen && (
          <div layer-name="Panel" style={{ position: 'absolute', top: 'calc(100% + 8px)', left: 0, zIndex: 1, display: 'flex' }}>
            <Calendar scheme={scheme} value={value} month={month} today={today} isDateDisabled={isDateDisabled} weekStartsOn={weekStartsOn} state={state === 'months' || state === 'years' ? state : 'days'} />
          </div>
        )}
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
