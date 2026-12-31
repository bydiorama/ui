// Multiselect as a Paper component: a view of multiselect.tsx (ADR 0034), not
// distributed. Items and Value are lists with commas between; code takes arrays.
// Open, the panel lies over what is below the field, as it does in code.
// The shadow is --ui-shadow-md, which Paper cannot hold as a token.
import Badge from '../badge/badge.paper.tsx';
import MultiselectOption from './multiselect-option.paper.tsx';

const COLOR = {
  light: {
    label: 'var(--ui-text-secondary)',
    ink: 'var(--ui-text-primary)',
    muted: 'var(--ui-text-muted)',
    placeholder: 'var(--ui-text-placeholder)',
    disabled: 'var(--ui-text-disabled)',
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
const BUTTON_SM = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-button-sm)',
  fontWeight: 'var(--ui-text-button-sm-weight)' as never,
  lineHeight: 'var(--ui-text-button-sm-leading)',
  letterSpacing: 'var(--ui-text-button-sm-tracking)',
};

const SIZE = {
  lg: { height: 'var(--ui-field-lg-height)', inset: 'var(--ui-space-lg)', lane: 'calc(1.5px + var(--ui-space-lg))', text: BODY_MD },
  md: { height: 'var(--ui-field-md-height)', inset: 'var(--ui-space-md)', lane: 'calc(1.5px + var(--ui-space-md))', text: BODY_MD },
  sm: { height: 'var(--ui-field-sm-height)', inset: 'var(--ui-space-sm)', lane: 'calc(1.5px + var(--ui-space-sm))', text: CAPTION },
};

// Griddy Chevron Down, Search and Close.
const DOWN = 'M12 16.54c-.32 0-.64-.12-.885-.365L3.97 9.03l1.06-1.06L12 14.94l6.97-6.97 1.06 1.06-7.145 7.145a1.245 1.245 0 0 1-.885.365Z';
const SEARCH = 'm21.78 20.72-5.62-5.62A7.96 7.96 0 0 0 18 10c0-4.41-3.59-8-8-8s-8 3.59-8 8 3.59 8 8 8a7.96 7.96 0 0 0 5.1-1.84l5.62 5.62 1.06-1.06ZM10 16.5A6.506 6.506 0 0 1 3.5 10c0-3.585 2.915-6.5 6.5-6.5s6.5 2.915 6.5 6.5-2.915 6.5-6.5 6.5Z';
const CLOSE = 'm20.28 4.78-1.06-1.06L12 10.94 4.78 3.72 3.72 4.78 10.94 12l-7.22 7.22 1.06 1.06L12 13.06l7.22 7.22 1.06-1.06L13.06 12l7.22-7.22Z';

/** "Brand concept, Brand strategy" as a list. */
const list = (text: string) =>
  text
    .split(',')
    .map((part) => part.trim())
    .filter((part) => part !== '');

export default function Multiselect({
  label = 'Services',
  items = 'Brand concept, Brand development, Brand guidelines, Brand strategy',
  value = 'Brand strategy',
  placeholder = 'Select',
  searchPlaceholder = 'Search',
  size = 'lg',
  isLabelHidden = false,
  isDisabled = false,
  state = 'rest',
  scheme = 'light',
}: {
  label?: string;
  /** The options, with commas between. */
  items?: string;
  /** The chosen options, with commas between. Empty shows the placeholder. */
  value?: string;
  placeholder?: string;
  searchPlaceholder?: string;
  size?: 'lg' | 'md' | 'sm';
  isLabelHidden?: boolean;
  isDisabled?: boolean;
  /** Paper only. In code this comes from the pointer and keyboard. Open lays the panel over what is below. */
  state?: 'rest' | 'hover' | 'focus' | 'open';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
}) {
  const c = COLOR[scheme];
  const s = SIZE[size];
  const chosen = list(value);
  const isFocused = state === 'focus' && !isDisabled;
  const isOpen = state === 'open' && !isDisabled;
  const edge = isFocused ? c.edgeFocus : state === 'hover' && !isDisabled ? c.edgeHover : c.edge;
  const ink = isDisabled ? c.disabled : c.ink;

  return (
    <div layer-name="Multiselect" style={{ display: 'flex', flexDirection: 'column', flexShrink: 0, width: '100%', minWidth: 224, gap: 'var(--ui-space-sm)' }}>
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
            gap: 'var(--ui-space-sm)',
            paddingInline: s.inset,
            border: '1.5px solid ' + edge,
            borderRadius: 'var(--ui-radius-md)',
            backgroundColor: isDisabled ? c.fieldOff : c.field,
            ...(isFocused ? { boxShadow: '0 0 0 2px ' + c.gap + ', 0 0 0 4px ' + c.focus } : {}),
          }}
        >
          <span layer-name="Value" style={{ ...s.text, flexGrow: 1, flexBasis: 0, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: chosen.length > 0 ? ink : c.placeholder }}>
            {chosen.length > 0 ? chosen.length + ' selected' : placeholder}
          </span>
          <svg layer-name="Chevron" width="16" height="16" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
            <path d={DOWN} style={{ fill: c.label }} />
          </svg>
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
              width: '100%',
              minWidth: 256,
              padding: 'var(--ui-space-xs)',
              border: '1px solid ' + c.edge,
              borderRadius: 'var(--ui-radius-md)',
              backgroundColor: c.panel,
              boxShadow: '0 1px 3px ' + c.shadowFar + ', 0 0.5px 1.5px ' + c.shadowNear,
            }}
          >
            <div layer-name="Search row" style={{ display: 'flex', paddingBottom: 'var(--ui-space-xs)' }}>
              <div
                layer-name="Search"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  boxSizing: 'border-box',
                  width: '100%',
                  height: 'var(--ui-field-md-height)',
                  gap: 'var(--ui-space-sm)',
                  paddingInline: 'var(--ui-space-lg)',
                  paddingBlock: 'var(--ui-space-xs)',
                  borderRadius: 'var(--ui-radius-sm)',
                  backgroundColor: c.field,
                  boxShadow: '0 0 0 1px ' + c.edgeFocus,
                }}
              >
                <span layer-name="Search placeholder" style={{ ...BUTTON_SM, flexGrow: 1, flexBasis: 0, minWidth: 0, color: c.placeholder }}>
                  {searchPlaceholder}
                </span>
                <svg layer-name="Search glyph" width="16" height="16" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
                  <path d={SEARCH} style={{ fill: c.label }} />
                </svg>
              </div>
            </div>
            <div layer-name="Options" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--ui-space-sm)' }}>
              {list(items).map((item) => (
                <MultiselectOption key={item} scheme={scheme} isSelected={chosen.includes(item)}>
                  {item}
                </MultiselectOption>
              ))}
            </div>
          </div>
        )}
      </div>
      {chosen.length > 0 && (
        <div layer-name="Chips" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--ui-space-sm)', paddingInline: 'var(--ui-space-xs)' }}>
          {chosen.map((item) => (
            <Badge
              key={item}
              scheme={scheme}
              iconEnd={
                <span layer-name="Remove" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, width: 16, height: 16 }}>
                  <svg layer-name="Cross" width="12" height="12" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
                    <path d={CLOSE} style={{ fill: c.muted }} />
                  </svg>
                </span>
              }
            >
              {item}
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}
