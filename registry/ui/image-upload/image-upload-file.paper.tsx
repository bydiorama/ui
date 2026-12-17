// ImageUpload.File as a Paper component: a view of image-upload.tsx (ADR 0034),
// not distributed. One file, as it uploads or once it has.
import Progress from '../progress/progress.paper.tsx';

const COLOR = {
  light: {
    fill: 'var(--ui-bg-elevated)',
    edge: 'var(--ui-border-subtle)',
    thumb: 'var(--ui-bg-sunken)',
    hover: 'var(--ui-bg-hover)',
    ink: 'var(--ui-text-primary)',
    muted: 'var(--ui-text-muted)',
    gap: 'var(--ui-bg-base)',
    focus: 'var(--ui-focus-ring-color)',
  },
  dark: {
    fill: 'var(--ui-dark-bg-elevated)',
    edge: 'var(--ui-dark-border-subtle)',
    thumb: 'var(--ui-dark-bg-sunken)',
    hover: 'var(--ui-dark-bg-hover)',
    ink: 'var(--ui-dark-text-primary)',
    muted: 'var(--ui-dark-text-muted)',
    gap: 'var(--ui-dark-bg-base)',
    focus: 'var(--ui-dark-focus-ring-color)',
  },
};

const BODY_SM = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-body-sm)',
  fontWeight: 'var(--ui-text-body-sm-weight)' as never,
  lineHeight: 'var(--ui-text-body-sm-leading)',
  letterSpacing: 'var(--ui-text-body-sm-tracking)',
};
const CAPTION = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-caption)',
  fontWeight: 'var(--ui-text-caption-weight)' as never,
  lineHeight: 'var(--ui-text-caption-leading)',
  letterSpacing: 'var(--ui-text-caption-tracking)',
};

// Griddy Image and Close.
const IMAGE = 'M5.75 3h12.5A2.755 2.755 0 0 1 21 5.75v12.5A2.755 2.755 0 0 1 18.25 21H5.75A2.755 2.755 0 0 1 3 18.25V5.75A2.755 2.755 0 0 1 5.75 3Zm12.5 1.5H5.75c-.69 0-1.25.56-1.25 1.25v11.19l3.865-3.865a1.258 1.258 0 0 1 1.77 0L11.5 14.44l4.115-4.115a1.258 1.258 0 0 1 1.77 0L19.5 12.44V5.75c0-.69-.56-1.25-1.25-1.25Zm-12.5 15h12.5v.005c.69 0 1.25-.56 1.25-1.25v-3.69l-3-3-5 5-2.25-2.25-4.57 4.57c.215.365.61.615 1.07.615ZM11 8.5a2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1 5 0Zm-1.5 0c0-.55-.45-1-1-1s-1 .45-1 1 .45 1 1 1 1-.45 1-1Z';
const CLOSE = 'm20.28 4.78-1.06-1.06L12 10.94 4.78 3.72 3.72 4.78 10.94 12l-7.22 7.22 1.06 1.06L12 13.06l7.22 7.22 1.06-1.06L13.06 12l7.22-7.22Z';

export default function ImageUploadFile({
  name = 'hero-cover.jpg',
  detail = '1.4 MB of 2.2 MB',
  value = 62,
  cancelLabel = 'Cancel upload',
  state = 'rest',
  scheme = 'light',
  icon,
}: {
  name?: string;
  /** Empty hides it. In code, leave it out. */
  detail?: string;
  /** Percent complete. Below 0 there is no bar, for a file that has finished. In code, leave it out then. */
  value?: number;
  /** Read out, not shown. Empty leaves the control out. */
  cancelLabel?: string;
  /** Paper only. The cancel control's, which in code come from the pointer and keyboard. */
  state?: 'rest' | 'hover' | 'focus';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
  /** A picture or a 16px file glyph. Empty shows Image. */
  icon?: JSX.Element;
}) {
  const c = COLOR[scheme];

  return (
    <div
      layer-name="Image upload file"
      style={{
        display: 'flex',
        alignItems: 'center',
        flexShrink: 0,
        boxSizing: 'border-box',
        width: '100%',
        gap: 'var(--ui-space-md)',
        padding: 'var(--ui-space-md)',
        border: '1.5px solid ' + c.edge,
        borderRadius: 'var(--ui-radius-lg)',
        backgroundColor: c.fill,
      }}
    >
      <div layer-name="Thumb" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, width: 40, height: 40, overflow: 'clip', borderRadius: 'var(--ui-radius-sm)', backgroundColor: c.thumb }}>
        {icon || (
          <svg layer-name="Image" width="16" height="16" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
            <path fillRule="evenodd" clipRule="evenodd" d={IMAGE} style={{ fill: c.muted }} />
          </svg>
        )}
      </div>
      <div layer-name="Text" style={{ display: 'flex', flexDirection: 'column', flexGrow: 1, flexBasis: 0, minWidth: 0, gap: 'var(--ui-space-xs)' }}>
        <div layer-name="First line" style={{ display: 'flex', alignItems: 'center', gap: 'var(--ui-space-sm)' }}>
          <span layer-name="Name" style={{ ...BODY_SM, flexGrow: 1, flexBasis: 0, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: c.ink }}>
            {name}
          </span>
          {value >= 0 && (
            <span layer-name="Percent" style={{ ...CAPTION, flexShrink: 0, color: c.muted }}>
              {String(Math.round(value)) + '%'}
            </span>
          )}
        </div>
        {value >= 0 && <Progress size="xs" value={value} label={name} isLabelHidden scheme={scheme} />}
        {detail !== '' && (
          <span layer-name="Detail" style={{ ...CAPTION, color: c.muted }}>
            {detail}
          </span>
        )}
      </div>
      {cancelLabel !== '' && (
        <div
          layer-name="Cancel"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            width: 24,
            height: 24,
            borderRadius: 'var(--ui-radius-sm)',
            ...(state === 'hover' ? { backgroundColor: c.hover } : {}),
            ...(state === 'focus' ? { boxShadow: '0 0 0 2px ' + c.gap + ', 0 0 0 4px ' + c.focus } : {}),
          }}
        >
          <svg layer-name="Cross" width="16" height="16" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
            <path d={CLOSE} style={{ fill: state === 'hover' ? c.ink : c.muted }} />
          </svg>
        </div>
      )}
    </div>
  );
}
