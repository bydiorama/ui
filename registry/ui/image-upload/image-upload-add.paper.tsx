// ImageUpload.Add as a Paper component: a view of image-upload.tsx (ADR 0034),
// not distributed. Its name is not visible, so it is not drawn: code needs one in
// `label`.
const COLOR = {
  light: {
    fill: 'var(--ui-bg-sunken)',
    hover: 'var(--ui-bg-hover)',
    muted: 'var(--ui-text-muted)',
    ink: 'var(--ui-text-primary)',
    disabled: 'var(--ui-text-disabled)',
    gap: 'var(--ui-bg-base)',
    focus: 'var(--ui-focus-ring-color)',
  },
  dark: {
    fill: 'var(--ui-dark-bg-sunken)',
    hover: 'var(--ui-dark-bg-hover)',
    muted: 'var(--ui-dark-text-muted)',
    ink: 'var(--ui-dark-text-primary)',
    disabled: 'var(--ui-dark-text-disabled)',
    gap: 'var(--ui-dark-bg-base)',
    focus: 'var(--ui-dark-focus-ring-color)',
  },
};

// Griddy Plus.
const PLUS = 'M20 11.25h-7.25V4h-1.5v7.25H4v1.5h7.25V20h1.5v-7.25H20v-1.5Z';

export default function ImageUploadAdd({
  isDisabled = false,
  state = 'rest',
  scheme = 'light',
}: {
  isDisabled?: boolean;
  /** Paper only. In code this comes from the pointer and keyboard. */
  state?: 'rest' | 'hover' | 'focus';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
}) {
  const c = COLOR[scheme];
  const isHover = state === 'hover' && !isDisabled;
  const ink = isDisabled ? c.disabled : isHover ? c.ink : c.muted;

  return (
    <div
      layer-name="Image upload add"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        width: 92,
        height: 92,
        borderRadius: 'var(--ui-radius-md)',
        backgroundColor: isHover ? c.hover : c.fill,
        ...(state === 'focus' && !isDisabled ? { boxShadow: '0 0 0 2px ' + c.gap + ', 0 0 0 4px ' + c.focus } : {}),
      }}
    >
      <svg layer-name="Plus" width="16" height="16" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
        <path d={PLUS} style={{ fill: ink }} />
      </svg>
    </div>
  );
}
