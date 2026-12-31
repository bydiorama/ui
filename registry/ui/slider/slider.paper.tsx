// Slider as a Paper component: a view of slider.tsx (ADR 0034), not distributed.
import ChromeControl from '../header/chrome-control.paper.tsx';

const COLOR = {
  light: {
    track: 'var(--ui-bg-sunken)',
    // The two stops of --ui-gradient-accent. Paper holds no gradient token.
    accent: 'var(--ui-bg-accent)',
    accentEnd: 'var(--ui-bg-accent-hover)',
    fillOff: 'var(--ui-bg-field-chrome-disabled)',
    thumb: 'var(--ui-bg-base)',
    thumbEdge: 'var(--ui-bg-accent-legible)',
    edgeSubtle: 'var(--ui-border-subtle)',
    edgeDefault: 'var(--ui-border-default)',
    edgeStrong: 'var(--ui-border-strong)',
    bar: 'var(--ui-bg-elevated)',
    barOff: 'var(--ui-bg-field-disabled)',
    wash: 'var(--ui-bg-accent-subtle)',
    washHover: 'var(--ui-bg-accent-subtle-hover)',
    primary: 'var(--ui-text-primary)',
    secondary: 'var(--ui-text-secondary)',
    muted: 'var(--ui-text-muted)',
    disabled: 'var(--ui-text-disabled)',
    ring: 'var(--ui-focus-ring-color)',
    shadow: 'color-mix(in srgb, var(--ui-text-primary) 16%, transparent)',
    shadowFar: 'color-mix(in srgb, var(--ui-text-primary) 14%, transparent)',
    shadowNear: 'color-mix(in srgb, var(--ui-text-primary) 8%, transparent)',
  },
  dark: {
    track: 'var(--ui-dark-bg-sunken)',
    accent: 'var(--ui-dark-bg-accent)',
    accentEnd: 'var(--ui-dark-bg-accent-hover)',
    fillOff: 'var(--ui-dark-bg-field-chrome-disabled)',
    thumb: 'var(--ui-dark-bg-base)',
    thumbEdge: 'var(--ui-dark-bg-accent-legible)',
    edgeSubtle: 'var(--ui-dark-border-subtle)',
    edgeDefault: 'var(--ui-dark-border-default)',
    edgeStrong: 'var(--ui-dark-border-strong)',
    bar: 'var(--ui-dark-bg-elevated)',
    barOff: 'var(--ui-dark-bg-field-disabled)',
    wash: 'var(--ui-dark-bg-accent-subtle)',
    washHover: 'var(--ui-dark-bg-accent-subtle-hover)',
    primary: 'var(--ui-dark-text-primary)',
    secondary: 'var(--ui-dark-text-secondary)',
    muted: 'var(--ui-dark-text-muted)',
    disabled: 'var(--ui-dark-text-disabled)',
    ring: 'var(--ui-dark-focus-ring-color)',
    shadow: 'color-mix(in srgb, var(--ui-dark-bg-base) 25.6%, transparent)',
    shadowFar: 'color-mix(in srgb, var(--ui-dark-bg-base) 22.4%, transparent)',
    shadowNear: 'color-mix(in srgb, var(--ui-dark-bg-base) 12.8%, transparent)',
  },
};

const BODY_SM = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-body-sm)',
  fontWeight: 'var(--ui-text-body-sm-weight)' as never,
  lineHeight: 'var(--ui-text-body-sm-leading)',
  letterSpacing: 'var(--ui-text-body-sm-tracking)',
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

/** The track's height, the thumb's box, and the room above and below that makes a 24px target. */
const TRACK = {
  sm: { height: 8, thumb: 16, thumbHeight: 16, pad: 'var(--ui-space-sm)', radius: 'var(--ui-radius-full)' },
  md: { height: 16, thumb: 16, thumbHeight: 16, pad: 'var(--ui-space-xs)', radius: 'var(--ui-radius-full)' },
  lg: { height: 24, thumb: 24, thumbHeight: 24, pad: 0, radius: 'var(--ui-radius-full)' },
  xl: { height: 32, thumb: 16, thumbHeight: 32, pad: 0, radius: 'var(--ui-radius-md)' },
};
const BAR = {
  sm: { height: 'var(--ui-field-sm-height)', inset: 'var(--ui-space-sm)', handle: 16, text: CAPTION },
  md: { height: 'var(--ui-field-md-height)', inset: 'var(--ui-space-md)', handle: 24, text: BODY_SM },
  lg: { height: 'var(--ui-field-lg-height)', inset: 'var(--ui-space-lg)', handle: 32, text: BODY_MD },
};

// Griddy Minus and Plus.
const MINUS = 'M20 11.25H4v1.5h16v-1.5Z';
const PLUS = 'M20 11.25h-7.25V4h-1.5v7.25H4v1.5h7.25V20h1.5v-7.25H20v-1.5Z';

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

export default function Slider({
  label = 'Opacity',
  value = 40,
  min = 0,
  max = 100,
  origin = '',
  formatValue = '',
  variant = 'track',
  size = 'md',
  isLabelHidden = false,
  hasValueText = true,
  isDisabled = false,
  hasSteppers = false,
  startLabel = '',
  endLabel = '',
  state = 'rest',
  scheme = 'light',
  decrementIcon,
  incrementIcon,
  valueControl,
}: {
  label?: string;
  value?: number;
  min?: number;
  max?: number;
  /** The number the fill starts from, such as 0 in a range of -50 to 50. Empty fills from the start. */
  origin?: string;
  /** The value as text, such as 40%. Empty shows the number. In code this is a function. */
  formatValue?: string;
  /** Inline is one bar with the label and the value in it. It takes no steppers, ends or value control. */
  variant?: 'track' | 'inline';
  /** Xl is for a row with other 32px controls. Inline has no xl. */
  size?: 'sm' | 'md' | 'lg' | 'xl';
  isLabelHidden?: boolean;
  /** Inline always shows it. */
  hasValueText?: boolean;
  isDisabled?: boolean;
  /** Each needs a label in code. */
  hasSteppers?: boolean;
  /** Under the start of the track. Empty hides it. */
  startLabel?: string;
  /** Under the end of the track. Empty hides it. */
  endLabel?: string;
  /** Paper only. In code this comes from the pointer and keyboard. Dragging looks like hover. */
  state?: 'rest' | 'hover' | 'focus';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
  /** Replaces the minus. 16px. */
  decrementIcon?: JSX.Element;
  /** Replaces the plus. 16px. */
  incrementIcon?: JSX.Element;
  /** Shown after the track, such as a small Select. */
  valueControl?: JSX.Element;
}) {
  const c = COLOR[scheme];
  const isHover = state === 'hover' && !isDisabled;
  const isFocus = state === 'focus' && !isDisabled;
  const ring = '0 0 0 2px ' + c.thumb + ', 0 0 0 4px ' + c.ring;

  const current = clamp(value, min, max);
  const share = (number: number) => (max > min ? ((number - min) / (max - min)) * 100 : 0);
  const at = share(current);
  const hasOrigin = origin.trim() !== '' && !Number.isNaN(Number(origin));
  const from = hasOrigin ? clamp(Number(origin), min, max) : min;
  const lean = hasOrigin ? Math.sign(current - from) : 0;
  const fillLeft = Math.min(share(from), at) + '%';
  const fillWidth = Math.abs(at - share(from)) + '%';
  const reading = formatValue || current.toLocaleString('en-US');

  if (variant === 'inline') {
    const g = BAR[size === 'xl' ? 'md' : size];
    const notch = { position: 'absolute', left: 'calc(' + share(from) + '% - 1px)', width: 2, height: 6, backgroundColor: c.edgeDefault } as const;
    return (
      <div layer-name="Slider" style={{ display: 'flex', flexDirection: 'column', width: '100%' }}>
        <div
          layer-name="Bar"
          style={{
            position: 'relative',
            display: 'flex',
            flexShrink: 0,
            alignItems: 'center',
            boxSizing: 'border-box',
            width: '100%',
            height: g.height,
            borderRadius: 'var(--ui-radius-md)',
            overflow: 'clip',
            backgroundColor: isDisabled ? c.barOff : c.bar,
            ...(isFocus ? { boxShadow: ring } : {}),
          }}
        >
          <div
            layer-name="Fill"
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              left: fillLeft,
              // Without an origin the fill ends under the middle of the 2px handle.
              width: hasOrigin ? fillWidth : 'calc((100% - 2px) * ' + at / 100 + ' + 1px)',
              backgroundColor: isDisabled ? c.fillOff : isHover ? c.washHover : c.wash,
            }}
          />
          {hasOrigin && <div layer-name="Origin top" style={{ ...notch, top: 0, borderBottomLeftRadius: 'var(--ui-radius-full)', borderBottomRightRadius: 'var(--ui-radius-full)' }} />}
          {hasOrigin && <div layer-name="Origin bottom" style={{ ...notch, bottom: 0, borderTopLeftRadius: 'var(--ui-radius-full)', borderTopRightRadius: 'var(--ui-radius-full)' }} />}
          <div
            layer-name="Handle"
            style={{
              position: 'absolute',
              top: 'calc(50% - ' + g.handle / 2 + 'px)',
              left: 'calc((100% - 2px) * ' + at / 100 + ')',
              width: 2,
              height: g.handle,
              borderRadius: 'var(--ui-radius-full)',
              backgroundColor: isDisabled ? c.disabled : isHover || isFocus ? c.primary : c.edgeStrong,
            }}
          />
          <div
            layer-name="Text"
            style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'space-between', boxSizing: 'border-box', width: '100%', gap: 'var(--ui-space-sm)', paddingInline: g.inset }}
          >
            {!isLabelHidden && (
              <span layer-name="Label" style={{ ...g.text, flex: '1 1 0%', minWidth: 0, overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis', color: isDisabled ? c.disabled : c.secondary }}>
                {label}
              </span>
            )}
            <span layer-name="Value" style={{ ...g.text, flexShrink: 0, fontVariantNumeric: 'tabular-nums', color: isDisabled ? c.disabled : c.primary }}>
              {reading}
            </span>
          </div>
        </div>
      </div>
    );
  }

  const g = TRACK[size];
  const thumbShadow = isFocus
    ? ring + ', 0 0.5px 1.5px ' + c.shadow
    : isHover
      ? '0 1px 3px ' + c.shadowFar + ', 0 0.5px 1.5px ' + c.shadowNear
      : '0 0.5px 1.5px ' + c.shadow;
  const stepper = (isOff: boolean, name: string, path: string, icon?: JSX.Element) => (
    <ChromeControl layer-name={name} disabled={isOff} scheme={scheme}>
      {icon ?? (
        <svg layer-name="Symbol" width="16" height="16" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
          <path d={path} style={{ fill: isOff ? c.disabled : c.primary }} />
        </svg>
      )}
    </ChromeControl>
  );
  const pole = (isLeaning: boolean) => (isDisabled ? c.disabled : isLeaning ? c.primary : c.muted);

  return (
    <div layer-name="Slider" style={{ display: 'flex', flexDirection: 'column', width: '100%', gap: 'var(--ui-space-sm)' }}>
      {(!isLabelHidden || hasValueText) && (
        <div layer-name="Text" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--ui-space-sm)' }}>
          {!isLabelHidden && (
            <span layer-name="Label" style={{ ...BODY_SM, flex: '1 1 0%', color: isDisabled ? c.disabled : c.muted }}>
              {label}
            </span>
          )}
          {hasValueText && (
            <span layer-name="Value" style={{ ...BODY_SM, flexShrink: 0, fontVariantNumeric: 'tabular-nums', color: isDisabled ? c.disabled : c.primary }}>
              {reading}
            </span>
          )}
        </div>
      )}
      <div layer-name="Row" style={{ display: 'flex', alignItems: 'center', width: '100%', gap: 'var(--ui-space-sm)' }}>
        {hasSteppers && stepper(isDisabled || current <= min, 'Decrement', MINUS, decrementIcon)}
        <div
          layer-name="Control"
          style={{ display: 'flex', flex: '1 1 0%', alignItems: 'center', boxSizing: 'border-box', minWidth: 0, paddingBlock: g.pad, paddingInline: g.thumb / 2 }}
        >
          <div layer-name="Track" style={{ position: 'relative', flexShrink: 0, width: '100%', height: g.height, borderRadius: g.radius, backgroundColor: c.track }}>
            <div
              layer-name="Fill"
              style={{
                position: 'absolute',
                top: 0,
                bottom: 0,
                left: fillLeft,
                width: fillWidth,
                // Square where it runs under the thumb, and at an origin.
                borderTopLeftRadius: hasOrigin ? 0 : g.radius,
                borderBottomLeftRadius: hasOrigin ? 0 : g.radius,
                // It deepens toward the thumb, whichever way that is.
                ...(isDisabled ? { backgroundColor: c.fillOff } : { backgroundImage: 'linear-gradient(in oklab ' + (lean < 0 ? 270 : 90) + 'deg, ' + c.accent + ' 50%, ' + c.accentEnd + ' 100%)' }),
              }}
            />
            {hasOrigin && (
              <div
                layer-name="Origin"
                style={{ position: 'absolute', top: -4, bottom: -4, left: 'calc(' + share(from) + '% - 1px)', width: 2, borderRadius: 'var(--ui-radius-full)', backgroundColor: isDisabled ? c.edgeSubtle : c.edgeDefault }}
              />
            )}
            <div
              layer-name="Thumb"
              style={{
                position: 'absolute',
                top: (g.height - g.thumbHeight) / 2,
                left: 'calc(' + at + '% - ' + g.thumb / 2 + 'px)',
                boxSizing: 'border-box',
                width: g.thumb,
                height: g.thumbHeight,
                border: '2px solid ' + (isDisabled ? c.edgeSubtle : c.thumbEdge),
                borderRadius: 'var(--ui-radius-full)',
                backgroundColor: c.thumb,
                ...(isDisabled ? {} : { boxShadow: thumbShadow }),
              }}
            />
          </div>
        </div>
        {hasSteppers && stepper(isDisabled || current >= max, 'Increment', PLUS, incrementIcon)}
        {valueControl}
      </div>
      {(startLabel !== '' || endLabel !== '') && (
        <div layer-name="Ends" style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 'var(--ui-space-sm)' }}>
          <span layer-name="Start label" style={{ ...CAPTION, color: pole(lean < 0) }}>
            {startLabel}
          </span>
          <span layer-name="End label" style={{ ...CAPTION, textAlign: 'right', color: pole(lean > 0) }}>
            {endLabel}
          </span>
        </div>
      )}
    </div>
  );
}
