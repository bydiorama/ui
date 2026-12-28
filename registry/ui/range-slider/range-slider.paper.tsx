// RangeSlider as a Paper component: a view of range-slider.tsx (ADR 0034), not
// distributed. Its track and thumbs are Slider's.
const COLOR = {
  light: {
    track: 'var(--ui-bg-sunken)',
    accent: 'var(--ui-bg-accent)',
    fillOff: 'var(--ui-bg-field-chrome-disabled)',
    thumb: 'var(--ui-bg-base)',
    thumbEdge: 'var(--ui-bg-accent-legible)',
    edgeSubtle: 'var(--ui-border-subtle)',
    primary: 'var(--ui-text-primary)',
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
    fillOff: 'var(--ui-dark-bg-field-chrome-disabled)',
    thumb: 'var(--ui-dark-bg-base)',
    thumbEdge: 'var(--ui-dark-bg-accent-legible)',
    edgeSubtle: 'var(--ui-dark-border-subtle)',
    primary: 'var(--ui-dark-text-primary)',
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

/** The track's height, the thumb's box, and the room above and below that makes a 24px target. */
const TRACK = {
  sm: { height: 8, thumb: 16, thumbHeight: 16, pad: 'var(--ui-space-sm)', radius: 'var(--ui-radius-full)' },
  md: { height: 16, thumb: 16, thumbHeight: 16, pad: 'var(--ui-space-xs)', radius: 'var(--ui-radius-full)' },
  lg: { height: 24, thumb: 24, thumbHeight: 24, pad: 0, radius: 'var(--ui-radius-full)' },
  xl: { height: 32, thumb: 16, thumbHeight: 32, pad: 0, radius: 'var(--ui-radius-md)' },
};

export default function RangeSlider({
  label = 'Price',
  value = '20, 60',
  min = 0,
  max = 100,
  formatValue = '',
  size = 'md',
  isLabelHidden = false,
  hasValueText = true,
  isDisabled = false,
  state = 'rest',
  scheme = 'light',
  valueControl,
}: {
  label?: string;
  /** The two ends, the lower first, as 20, 60. In code this is a pair of numbers. */
  value?: string;
  min?: number;
  max?: number;
  /** The range as text, such as €20 – €60. Empty shows the numbers. In code this is a function for one end. */
  formatValue?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  isLabelHidden?: boolean;
  hasValueText?: boolean;
  isDisabled?: boolean;
  /** Paper only, and drawn on the start thumb. In code this comes from the pointer and keyboard. */
  state?: 'rest' | 'hover' | 'focus';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
  /** Shown under the track, such as two small Inputs. */
  valueControl?: JSX.Element;
}) {
  const c = COLOR[scheme];
  const g = TRACK[size];
  const ends = value.split(',').map((end) => Math.min(max, Math.max(min, Number(end) || 0)));
  const [start = min, end = max] = ends;
  const share = (number: number) => (max > min ? ((number - min) / (max - min)) * 100 : 0);
  const [low, high] = [start, end].map((number) => number.toLocaleString('en-US'));
  const reading = formatValue || (start === end ? low : low + ' – ' + high);
  const shadows = {
    rest: '0 0.5px 1.5px ' + c.shadow,
    hover: '0 1px 3px ' + c.shadowFar + ', 0 0.5px 1.5px ' + c.shadowNear,
    focus: '0 0 0 2px ' + c.thumb + ', 0 0 0 4px ' + c.ring + ', 0 0.5px 1.5px ' + c.shadow,
  };
  const thumb = (number: number, name: string, look: 'rest' | 'hover' | 'focus') => (
    <div
      layer-name={name}
      style={{
        position: 'absolute',
        top: (g.height - g.thumbHeight) / 2,
        left: 'calc(' + share(number) + '% - ' + g.thumb / 2 + 'px)',
        boxSizing: 'border-box',
        width: g.thumb,
        height: g.thumbHeight,
        border: '2px solid ' + (isDisabled ? c.edgeSubtle : c.thumbEdge),
        borderRadius: 'var(--ui-radius-full)',
        backgroundColor: c.thumb,
        ...(isDisabled ? {} : { boxShadow: shadows[look] }),
      }}
    />
  );

  return (
    <div layer-name="Range slider" style={{ display: 'flex', flexDirection: 'column', width: '100%', gap: 'var(--ui-space-sm)' }}>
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
      <div layer-name="Control" style={{ display: 'flex', alignItems: 'center', boxSizing: 'border-box', width: '100%', paddingBlock: g.pad, paddingInline: g.thumb / 2 }}>
        <div layer-name="Track" style={{ position: 'relative', flexShrink: 0, width: '100%', height: g.height, borderRadius: g.radius, backgroundColor: c.track }}>
          <div
            layer-name="Fill"
            style={{ position: 'absolute', top: 0, bottom: 0, left: share(start) + '%', width: share(end) - share(start) + '%', backgroundColor: isDisabled ? c.fillOff : c.accent }}
          />
          {thumb(start, 'Start thumb', state)}
          {thumb(end, 'End thumb', 'rest')}
        </div>
      </div>
      {valueControl}
    </div>
  );
}
