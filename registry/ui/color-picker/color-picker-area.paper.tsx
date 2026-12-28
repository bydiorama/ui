// The area of a ColorPicker, saturation across and brightness up, as a Paper
// component: a view of color-picker.tsx (ADR 0034), not distributed.
// Paper blends in oklab where code blends in sRGB. Fading one colour to clear
// comes out the same in both.
const COLOR = {
  light: {
    gap: 'var(--ui-bg-base)',
    focus: 'var(--ui-focus-ring-color)',
  },
  dark: {
    gap: 'var(--ui-dark-bg-base)',
    focus: 'var(--ui-dark-focus-ring-color)',
  },
};

/** The picker's own reading of a hex: hue 0 to 360, the rest 0 to 1. Anything else reads as white. */
const read = (text: string) => {
  const raw = text.trim().replace('#', '');
  const long = raw.length < 5 ? raw.split('').map((digit) => digit + digit).join('') : raw;
  const hex = /^([0-9a-f]{6}|[0-9a-f]{8})$/i.test(long) ? long : 'FFFFFF';
  const [r = 0, g = 0, b = 0, a = 1] = (hex.match(/../g) ?? []).map((pair) => parseInt(pair, 16) / 255);
  const max = Math.max(r, g, b);
  const span = max - Math.min(r, g, b);
  let hue = 0;
  if (span > 0) hue = max === r ? (g - b) / span : max === g ? (b - r) / span + 2 : (r - g) / span + 4;
  return { opaque: '#' + hex.slice(0, 6), hue: (hue * 60 + 360) % 360, saturation: max === 0 ? 0 : span / max, brightness: max, alpha: a };
};

export default function ColorPickerArea({
  value = '#1B6C84', // data: the sample colour
  state = 'rest',
  scheme = 'light',
}: {
  /** The colour, as #1B6C84. */
  value?: string;
  /** Paper only. Focus rings the thumb, where the arrow keys act. */
  state?: 'rest' | 'focus';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
}) {
  const c = COLOR[scheme];
  const { opaque, hue, saturation, brightness } = read(value);

  return (
    <div
      layer-name="Color picker area"
      style={{
        position: 'relative',
        display: 'flex',
        flexShrink: 0,
        width: '100%',
        height: 160,
        borderRadius: 'var(--ui-radius-md)',
        backgroundColor: 'hsl(' + hue + ' 100% 50%)', // data: the hue at full strength
        backgroundImage: 'linear-gradient(in oklab to top, #000000 0%, #00000000 100%), linear-gradient(in oklab to right, #FFFFFF 0%, #FFFFFF00 100%)', // data: black up, white across
      }}
    >
      <span
        layer-name="Thumb"
        style={{
          position: 'absolute',
          left: 'calc(' + saturation * 100 + '% - 8px)',
          top: 'calc(' + (1 - brightness) * 100 + '% - 8px)',
          boxSizing: 'border-box',
          width: 16,
          height: 16,
          border: '2px solid var(--ui-text-on-media)',
          borderRadius: 'var(--ui-radius-full)',
          boxShadow: state === 'focus' ? '0 0 0 2px ' + c.gap + ', 0 0 0 4px ' + c.focus : '0 0 0 1px var(--ui-bg-media)',
          backgroundColor: opaque,
        }}
      />
    </div>
  );
}
