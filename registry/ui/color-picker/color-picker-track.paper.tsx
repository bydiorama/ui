// The hue or the opacity track of a ColorPicker as a Paper component: a view of
// color-picker.tsx (ADR 0034), not distributed.
// The colours start and stop at the thumb's centre, 8px in. Paper takes no stops
// in pixels, so they are shares of the panel's 286px.
const COLOR = {
  light: {
    gap: 'var(--ui-bg-base)',
    focus: 'var(--ui-focus-ring-color)',
    edge: 'var(--ui-border-subtle)',
    base: 'var(--ui-bg-base)',
  },
  dark: {
    gap: 'var(--ui-dark-bg-base)',
    focus: 'var(--ui-dark-focus-ring-color)',
    edge: 'var(--ui-dark-border-subtle)',
    base: 'var(--ui-dark-bg-base)',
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

/** Squares of 8px, every other one, as one path. Paper draws no tiled gradient. */
const checker = (width: number, height: number) => {
  let path = '';
  for (let y = 0; y < height; y += 8) for (let x = y % 16 === 0 ? 8 : 0; x < width; x += 16) path += 'M' + x + ' ' + y + 'h8v8h-8Z';
  return path;
};

const FROM = (8 / 286) * 100;
const TO = 100 - FROM;

// Paper blends in oklab where code blends in sRGB, so the hues stand 15 degrees
// apart here and not 60: close enough that the two ways meet.
const HUES = Array.from({ length: 25 }, (_, i) => 'hsl(' + i * 15 + ' 100% 50%) ' + (FROM + ((TO - FROM) * i) / 24) + '%').join(', '); // data: the spectrum

export default function ColorPickerTrack({
  value = '#1B6C84', // data: the sample colour
  kind = 'hue',
  state = 'rest',
  scheme = 'light',
}: {
  /** The colour, as #1B6C84, or #1B6C8480 for one half see-through. */
  value?: string;
  kind?: 'hue' | 'opacity';
  /** Paper only. In code this comes from the keyboard. */
  state?: 'rest' | 'focus';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
}) {
  const c = COLOR[scheme];
  const { opaque, hue, alpha } = read(value);
  const isHue = kind === 'hue';
  const share = isHue ? Math.round(hue) / 360 : Math.round(alpha * 100) / 100;

  return (
    <div layer-name="Color picker track" style={{ position: 'relative', display: 'flex', flexShrink: 0, width: '100%', height: 16 }}>
      <div
        layer-name="Track"
        style={{
          position: 'relative',
          display: 'flex',
          width: '100%',
          height: 16,
          borderRadius: 'var(--ui-radius-full)',
          ...(isHue ? { backgroundImage: 'linear-gradient(in oklab to right, ' + HUES + ')' } : { overflow: 'hidden', backgroundColor: c.base }),
        }}
      >
        {!isHue && (
          <svg layer-name="Checker" width="640" height="16" viewBox="0 0 640 16" style={{ flexShrink: 0 }}>
            <path d={checker(640, 16)} style={{ fill: c.edge }} />
          </svg>
        )}
        {!isHue && (
          <div
            layer-name="Fade"
            style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundImage: 'linear-gradient(in oklab to right, ' + opaque + '00 ' + FROM + '%, ' + opaque + ' ' + TO + '%)' }}
          />
        )}
      </div>
      <span
        layer-name="Thumb"
        style={{
          position: 'absolute',
          left: 'calc((100% - 16px) * ' + share + ')',
          top: 0,
          boxSizing: 'border-box',
          width: 16,
          height: 16,
          border: '2px solid var(--ui-text-on-media)',
          borderRadius: 'var(--ui-radius-full)',
          boxShadow: state === 'focus' ? '0 0 0 2px ' + c.gap + ', 0 0 0 4px ' + c.focus : '0 0 0 1px var(--ui-bg-media)',
          backgroundColor: isHue ? 'hsl(' + hue + ' 100% 50%)' : value, // data: the colour under the thumb
        }}
      />
    </div>
  );
}
