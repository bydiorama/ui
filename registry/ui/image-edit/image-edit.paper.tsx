// ImageEdit as a Paper component: a view of image-edit.tsx (ADR 0034), not distributed.
import Slider from '../slider/slider.paper.tsx';

const COLOR = {
  light: {
    primary: 'var(--ui-text-primary)',
    secondary: 'var(--ui-text-secondary)',
    muted: 'var(--ui-text-muted)',
    disabled: 'var(--ui-text-disabled)',
    ringGap: 'var(--ui-bg-base)',
    ring: 'var(--ui-focus-ring-color)',
  },
  dark: {
    primary: 'var(--ui-dark-text-primary)',
    secondary: 'var(--ui-dark-text-secondary)',
    muted: 'var(--ui-dark-text-muted)',
    disabled: 'var(--ui-dark-text-disabled)',
    ringGap: 'var(--ui-dark-bg-base)',
    ring: 'var(--ui-dark-focus-ring-color)',
  },
};

// The stage, the window and its marks are the same in both schemes, as a photograph is.
const INK = 'var(--ui-text-on-media)';
const CROP = { rect: { width: 240, height: 168 }, circle: { width: 168, height: 168 } };

// Griddy RefreshCcw and RefreshCw.
const LEFT =
  'M12 3a8.976 8.976 0 0 0-7.5 4.03V3H3v5.75C3 9.44 3.56 10 4.25 10H10V8.5H5.365c1.29-2.45 3.83-4 6.635-4 4.135 0 7.5 3.365 7.5 7.5s-3.365 7.5-7.5 7.5a7.507 7.507 0 0 1-7.245-5.56l-1.45.39A9.012 9.012 0 0 0 12 21c4.96 0 9-4.04 9-9s-4.04-9-9-9Z';
const RIGHT =
  'M14 10h5.75c.69 0 1.25-.56 1.25-1.25V3h-1.5v4.03A8.976 8.976 0 0 0 12 3c-4.96 0-9 4.04-9 9s4.04 9 9 9a9.012 9.012 0 0 0 8.695-6.67l-1.45-.39A7.513 7.513 0 0 1 12 19.5c-4.135 0-7.5-3.365-7.5-7.5S7.865 4.5 12 4.5c2.805 0 5.34 1.55 6.635 4H14V10Z';

/** Each corner's two arms, as [name, style]. */
const MARKS = [
  ['Top left', { top: 0, left: 0 }],
  ['Top right', { top: 0, right: 0 }],
  ['Bottom left', { bottom: 0, left: 0 }],
  ['Bottom right', { bottom: 0, right: 0 }],
] as const;

export default function ImageEdit({
  src = '',
  shape = 'rect',
  zoom = 100,
  minZoom = 100,
  maxZoom = 300,
  hasRotation = false,
  rotation = 0,
  maxRotation = 45,
  zoomLabel = 'Zoom',
  rotationLabel = 'Rotate',
  state = 'rest',
  scheme = 'light',
}: {
  /**
   * The picture. Code grows any picture until it fills the window; Paper cannot
   * measure one, so use a picture about 16:9.
   * @control image
   */
  src?: string;
  shape?: 'rect' | 'circle';
  /** @unit % */
  zoom?: number;
  minZoom?: number;
  maxZoom?: number;
  hasRotation?: boolean;
  /** @unit deg */
  rotation?: number;
  maxRotation?: number;
  zoomLabel?: string;
  rotationLabel?: string;
  /** Paper only. In code this comes from the pointer and keyboard. Dragging shows the thirds. */
  state?: 'rest' | 'focus' | 'dragging';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
}) {
  const c = COLOR[scheme];
  const crop = CROP[shape];

  // What 100% means: the window is exactly covered at this rotation. Worked out
  // for a 16:9 picture in a 384px stage, the width a Modal gives it.
  const radians = (Math.abs(rotation) * Math.PI) / 180;
  const [cos, sin] = [Math.cos(radians), Math.sin(radians)];
  const cover = Math.max((crop.width * cos + crop.height * sin) / 384, (crop.width * sin + crop.height * cos) / 216, 1);
  const scale = (cover * zoom) / 100;

  const control = (name: string, label: string, reading: string, slider: JSX.Element) => (
    <div layer-name={name} style={{ display: 'flex', flexDirection: 'column', width: '100%', gap: 'var(--ui-space-sm)' }}>
      <div layer-name="Text" style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <span
          layer-name="Label"
          style={{
            fontFamily: 'var(--ui-font-body)',
            fontSize: 'var(--ui-text-label-md)',
            fontWeight: 'var(--ui-text-label-md-weight)' as never,
            lineHeight: 'var(--ui-text-label-md-leading)',
            letterSpacing: 'var(--ui-text-label-md-tracking)',
            color: c.secondary,
          }}
        >
          {label}
        </span>
        <span
          layer-name="Value"
          style={{
            fontFamily: 'var(--ui-font-body)',
            fontSize: 'var(--ui-text-caption)',
            fontWeight: 'var(--ui-text-caption-weight)' as never,
            lineHeight: 'var(--ui-text-caption-leading)',
            letterSpacing: 'var(--ui-text-caption-tracking)',
            color: c.muted,
          }}
        >
          {reading}
        </span>
      </div>
      {slider}
    </div>
  );
  const arrow = (path: string, name: string, isOff: boolean) => (
    <svg layer-name={name} width="16" height="16" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
      <path d={path} style={{ fill: isOff ? c.disabled : c.primary }} />
    </svg>
  );

  return (
    <div layer-name="Image edit" style={{ display: 'flex', flexDirection: 'column', width: '100%', gap: 'var(--ui-space-lg)' }}>
      <div
        layer-name="Stage"
        style={{
          position: 'relative',
          display: 'flex',
          flexShrink: 0,
          alignItems: 'center',
          justifyContent: 'center',
          boxSizing: 'border-box',
          width: '100%',
          height: 260,
          overflow: 'clip',
          borderRadius: 'var(--ui-radius-md)',
          backgroundColor: 'var(--ui-bg-media)',
          ...(state === 'focus' ? { boxShadow: '0 0 0 2px ' + c.ringGap + ', 0 0 0 4px ' + c.ring } : {}),
        }}
      >
        {src && (
          // Paper turns a layer around its top left corner and nothing else, so
          // that corner sits at the stage's centre and the picture around it.
          <div
            layer-name="Turn"
            style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              width: '100%',
              height: '100%',
              transform: 'rotate(' + rotation + 'deg)',
              transformOrigin: '0% 0%',
            }}
          >
            <img
              layer-name="Picture"
              src={src}
              alt=""
              style={{
                position: 'absolute',
                top: scale * -50 + '%',
                left: scale * -50 + '%',
                width: scale * 100 + '%',
                height: scale * 100 + '%',
                maxWidth: 'none',
                objectFit: 'contain',
              }}
            />
          </div>
        )}
        <div
          layer-name="Window"
          style={{
            position: 'relative',
            flexShrink: 0,
            boxSizing: 'border-box',
            width: crop.width,
            height: crop.height,
            border: '1.5px solid ' + INK,
            borderRadius: shape === 'circle' ? 'var(--ui-radius-full)' : 0,
            // One shadow dims everything outside the window, and the stage cuts it off.
            boxShadow: '0 0 0 9999px color-mix(in srgb, var(--ui-bg-media) 64%, transparent)',
          }}
        >
          {state === 'dragging' &&
            [1, 2].map((third) => <div key={third} layer-name="Upright third" style={{ position: 'absolute', top: 0, bottom: 0, left: (third * 100) / 3 + '%', width: 1, opacity: 0.45, backgroundColor: INK }} />)}
          {state === 'dragging' &&
            [1, 2].map((third) => <div key={third} layer-name="Level third" style={{ position: 'absolute', right: 0, left: 0, top: (third * 100) / 3 + '%', height: 1, opacity: 0.45, backgroundColor: INK }} />)}
          {shape === 'rect' && MARKS.map(([name, corner]) => <div key={name} layer-name="Corner arm" style={{ position: 'absolute', ...corner, width: 14, height: 3, backgroundColor: INK }} />)}
          {shape === 'rect' && MARKS.map(([name, corner]) => <div key={name} layer-name="Corner leg" style={{ position: 'absolute', ...corner, width: 3, height: 14, backgroundColor: INK }} />)}
        </div>
      </div>
      {control('Zoom', zoomLabel, Math.round(zoom) + '%', <Slider label={zoomLabel} isLabelHidden hasValueText={false} size="sm" min={minZoom} max={maxZoom} value={zoom} hasSteppers scheme={scheme} />)}
      {hasRotation &&
        control(
          'Rotation',
          rotationLabel,
          (rotation < 0 ? '−' : '') + Math.abs(Math.round(rotation)) + '°',
          <Slider
            label={rotationLabel}
            isLabelHidden
            hasValueText={false}
            size="sm"
            min={-maxRotation}
            max={maxRotation}
            origin="0"
            value={rotation}
            hasSteppers
            scheme={scheme}
            decrementIcon={arrow(LEFT, 'Rotate left', rotation <= -maxRotation)}
            incrementIcon={arrow(RIGHT, 'Rotate right', rotation >= maxRotation)}
          />,
        )}
    </div>
  );
}
