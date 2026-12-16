// Combobox as a Paper component: a view of combobox.tsx (ADR 0034), not
// distributed. The options are layers, and they do not filter as code's do: put
// in the ones the typed text leaves. Open, the panel lies over what is below.
// Not drawn: the fade over the options while a long list scrolls.
// The shadow is --ui-shadow-md, which Paper cannot hold as a token.
import ComboboxAction from './combobox-action.paper.tsx';
import ComboboxOption from './combobox-option.paper.tsx';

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
    panel: 'var(--ui-bg-surface)',
    hover: 'var(--ui-bg-hover)',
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
    chrome: 'var(--ui-dark-bg-field-chrome)',
    chromeOff: 'var(--ui-dark-bg-field-chrome-disabled)',
    panel: 'var(--ui-dark-bg-surface)',
    hover: 'var(--ui-dark-bg-hover)',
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
  lg: {
    height: 'var(--ui-field-lg-height)',
    gap: 'var(--ui-space-sm)',
    block: 'var(--ui-space-sm)',
    text: BODY_MD,
    inset: { soft: 'var(--ui-field-lg-inset)', full: 'calc(var(--ui-field-lg-inset) + var(--ui-space-xs))' },
    lane: { soft: 'calc(1.5px + var(--ui-field-lg-inset))', full: 'calc(1.5px + var(--ui-field-lg-inset) + var(--ui-space-xs))' },
  },
  md: {
    height: 'var(--ui-field-md-height)',
    gap: 'var(--ui-space-xs)',
    block: 'var(--ui-space-sm)',
    text: BODY_MD,
    inset: { soft: 'var(--ui-field-md-inset)', full: 'calc(var(--ui-field-md-inset) + var(--ui-space-xs))' },
    lane: { soft: 'calc(1.5px + var(--ui-field-md-inset))', full: 'calc(1.5px + var(--ui-field-md-inset) + var(--ui-space-xs))' },
  },
  sm: {
    height: 'var(--ui-field-sm-height)',
    gap: 'var(--ui-space-xs)',
    block: 'var(--ui-space-xs)',
    text: CAPTION,
    inset: { soft: 'var(--ui-field-sm-inset)', full: 'calc(var(--ui-field-sm-inset) + var(--ui-space-xs))' },
    lane: { soft: 'calc(1.5px + var(--ui-field-sm-inset))', full: 'calc(1.5px + var(--ui-field-sm-inset) + var(--ui-space-xs))' },
  },
};

// Griddy Chevron Up and Down, Close, Refresh Cw and Alert Circle.
const UP = 'M18.97 16.03 12 9.06l-6.97 6.97-1.06-1.06 7.145-7.145a1.258 1.258 0 0 1 1.77 0l7.145 7.145-1.06 1.06Z';
const DOWN = 'M12 16.54c-.32 0-.64-.12-.885-.365L3.97 9.03l1.06-1.06L12 14.94l6.97-6.97 1.06 1.06-7.145 7.145a1.245 1.245 0 0 1-.885.365Z';
const CLOSE = 'm20.28 4.78-1.06-1.06L12 10.94 4.78 3.72 3.72 4.78 10.94 12l-7.22 7.22 1.06 1.06L12 13.06l7.22 7.22 1.06-1.06L13.06 12l7.22-7.22Z';
const REFRESH = 'M14 10h5.75c.69 0 1.25-.56 1.25-1.25V3h-1.5v4.03A8.976 8.976 0 0 0 12 3c-4.96 0-9 4.04-9 9s4.04 9 9 9a9.012 9.012 0 0 0 8.695-6.67l-1.45-.39A7.513 7.513 0 0 1 12 19.5c-4.135 0-7.5-3.365-7.5-7.5S7.865 4.5 12 4.5c2.805 0 5.34 1.55 6.635 4H14V10Z';
const ALERT = 'M12 22C6.485 22 2 17.515 2 12S6.485 2 12 2s10 4.485 10 10-4.485 10-10 10Zm0-18.5c-4.685 0-8.5 3.815-8.5 8.5 0 4.685 3.815 8.5 8.5 8.5 4.685 0 8.5-3.815 8.5-8.5 0-4.685-3.815-8.5-8.5-8.5Zm.75 10V8h-1.5v5.5h1.5ZM13 16a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z';

export default function Combobox({
  label = 'Person',
  inputValue = '',
  placeholder = 'Search people',
  helperText = '',
  errorText = '',
  size = 'lg',
  shape = 'soft',
  surface = 'page',
  hasTrigger = true,
  isRequired = false,
  isInvalid = false,
  isLabelHidden = false,
  isDisabled = false,
  isLoading = false,
  loadingMessage = 'Searching…',
  emptyMessage = 'No results',
  listError = '',
  retryLabel = 'Try again',
  state = 'rest',
  scheme = 'light',
  children = [
    <ComboboxOption key="first" scheme={scheme}>Josef Müller-Brockmann</ComboboxOption>,
    <ComboboxOption key="second" scheme={scheme}>Johannes Gutenberg</ComboboxOption>,
    <ComboboxOption key="third" scheme={scheme}>Joseph-Marie Jacquard</ComboboxOption>,
  ],
  icon,
  action,
}: {
  label?: string;
  /** The text in the field. Empty shows the placeholder. */
  inputValue?: string;
  placeholder?: string;
  /** Empty hides it. In code, leave it out. */
  helperText?: string;
  /** Marks the field invalid, above the helper text. Empty hides it. In code, leave it out. */
  errorText?: string;
  size?: 'lg' | 'md' | 'sm';
  shape?: 'soft' | 'full';
  /** Chrome is a field inside a panel or a sheet. */
  surface?: 'page' | 'chrome';
  /** The chevron that opens the whole list. */
  hasTrigger?: boolean;
  isRequired?: boolean;
  /** Only when the message is shown elsewhere. */
  isInvalid?: boolean;
  isLabelHidden?: boolean;
  isDisabled?: boolean;
  /** With no options, the list says it is searching. */
  isLoading?: boolean;
  loadingMessage?: string;
  /** Shown when there are no options. */
  emptyMessage?: string;
  /** The list failed, and not the field: it takes the options' place. Empty hides it. */
  listError?: string;
  /** The row under List error. Empty hides it, as in code without onRetryAction. */
  retryLabel?: string;
  /** Paper only. In code this comes from the pointer and keyboard. Clear is the pointer on the clear button. Open lays the panel over what is below. */
  state?: 'rest' | 'hover' | 'focus' | 'clear' | 'open';
  /** Paper only. In code this comes from the page. Set it on each option too. */
  scheme?: 'light' | 'dark';
  /** Combobox options or Combobox groups, and one kind at a time. */
  children?: JSX.Element[];
  icon?: JSX.Element;
  /** A Combobox action, always last in the panel. */
  action?: JSX.Element;
}) {
  const c = COLOR[scheme];
  const s = SIZE[size];
  const LANE = s.lane[shape];
  const isOpen = state === 'open' && !isDisabled;
  const isFocused = (state === 'focus' || isOpen) && !isDisabled;
  const isClearHovered = state === 'clear';
  // Paper hands over an emptied slot as null.
  const hasOptions = (children ?? []).length > 0;
  const isLayered = hasOptions && listError === '';
  const status = listError !== '' ? listError : hasOptions ? '' : isLoading ? loadingMessage : emptyMessage;
  const fill = surface === 'chrome' ? (isDisabled ? c.chromeOff : c.chrome) : isDisabled ? c.fieldOff : c.field;

  let edge = c.edge;
  if ((state === 'hover' || isClearHovered) && !isDisabled) edge = c.edgeHover;
  if (isInvalid || errorText !== '') edge = c.danger;
  if (isFocused) edge = c.edgeFocus;

  return (
    <div layer-name="Combobox" style={{ display: 'flex', flexDirection: 'column', flexShrink: 0, width: '100%', minWidth: 224, gap: 'var(--ui-space-sm)' }}>
      {!isLabelHidden && (
        <span layer-name="Label" style={{ ...LABEL_MD, paddingInline: LANE, color: c.label }}>
          {label}
          {isRequired && <span layer-name="Required" style={{ color: c.danger }}>{' *'}</span>}
        </span>
      )}
      <div layer-name="Anchor" style={{ position: 'relative', display: 'flex', width: '100%' }}>
        <div
          layer-name="Control"
          style={{
            display: 'flex',
            alignItems: 'center',
            boxSizing: 'border-box',
            width: '100%',
            height: s.height,
            gap: s.gap,
            paddingInline: s.inset[shape],
            paddingBlock: s.block,
            overflow: 'hidden',
            border: '1.5px solid ' + edge,
            borderRadius: shape === 'full' ? 'var(--ui-radius-full)' : 'var(--ui-radius-md)',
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
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              fontWeight: 'var(--ui-weight-medium)' as never,
              color: inputValue === '' ? c.placeholder : isDisabled ? c.disabled : c.ink,
            }}
          >
            {inputValue === '' ? placeholder : inputValue}
          </span>
          {inputValue !== '' && !isDisabled && (
            <span
              layer-name="Clear"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                width: 24,
                height: 24,
                borderRadius: shape === 'full' ? 'var(--ui-radius-full)' : 'var(--ui-radius-sm)',
                ...(isClearHovered ? { backgroundColor: c.hover } : {}),
              }}
            >
              <svg layer-name="Cross" width="16" height="16" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
                <path d={CLOSE} style={{ fill: isClearHovered ? c.ink : c.muted }} />
              </svg>
            </span>
          )}
          {hasTrigger && (
            <svg layer-name="Chevron" width="16" height="16" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
              <path d={isOpen ? UP : DOWN} style={{ fill: isDisabled ? c.disabled : c.muted }} />
            </svg>
          )}
        </div>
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
              width: 'max-content',
              minWidth: '100%',
              overflow: 'hidden',
              padding: 'var(--ui-space-xs)',
              border: '1px solid ' + c.edge,
              borderRadius: 'var(--ui-radius-md)',
              backgroundColor: c.panel,
              boxShadow: '0 1px 3px ' + c.shadowFar + ', 0 0.5px 1.5px ' + c.shadowNear,
            }}
          >
            {status !== '' && (
              <div
                layer-name="Status"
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
                }}
              >
                {listError !== '' ? (
                  <svg layer-name="Alert" width="16" height="16" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
                    <path d={ALERT} fillRule="evenodd" clipRule="evenodd" style={{ fill: c.danger }} />
                  </svg>
                ) : isLoading ? (
                  <svg layer-name="Spinner" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke={c.muted} strokeWidth="2" style={{ flexShrink: 0 }}>
                    <circle cx="8" cy="8" r="7" opacity="0.3" />
                    <path d="M12.95 3.05a7 7 0 0 1 0 9.9" />
                  </svg>
                ) : null}
                <span layer-name="Status text" style={{ ...BODY_MD, flexGrow: 1, flexBasis: 0, minWidth: 0, color: listError !== '' ? c.ink : c.muted }}>
                  {status}
                </span>
              </div>
            )}
            {isLayered && (
              <div layer-name="Options" style={{ display: 'flex', flexDirection: 'column', width: '100%' }}>
                {children}
              </div>
            )}
            {listError !== '' && retryLabel !== '' && (
              <ComboboxAction
                scheme={scheme}
                icon={
                  <svg layer-name="Retry" width="16" height="16" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
                    <path d={REFRESH} style={{ fill: c.muted }} />
                  </svg>
                }
              >
                {retryLabel}
              </ComboboxAction>
            )}
            {action && (
              <div layer-name="Action region" style={{ display: 'flex', flexDirection: 'column', width: '100%', paddingTop: 'var(--ui-space-sm)' }}>
                {action}
              </div>
            )}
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
