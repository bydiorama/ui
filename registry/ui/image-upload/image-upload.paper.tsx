// ImageUpload as a Paper component: a view of image-upload.tsx (ADR 0034), not
// distributed. Error text decides, as it does in code: with it, the field is
// rejected whatever Status says.

const COLOR = {
  light: {
    label: 'var(--ui-text-secondary)',
    muted: 'var(--ui-text-muted)',
    link: 'var(--ui-text-link)',
    disabled: 'var(--ui-text-disabled)',
    danger: 'var(--ui-intent-danger-fg)',
    onDanger: 'var(--ui-text-on-danger-subtle)',
    frame: 'var(--ui-bg-surface)',
    well: 'var(--ui-bg-elevated)',
    wellDrag: 'var(--ui-bg-accent-subtle)',
    wellDanger: 'var(--ui-intent-danger-bg)',
    edge: 'var(--ui-border-subtle)',
    edgeFocus: 'var(--ui-border-focus)',
    gap: 'var(--ui-bg-base)',
    focus: 'var(--ui-focus-ring-color)',
  },
  dark: {
    label: 'var(--ui-dark-text-secondary)',
    muted: 'var(--ui-dark-text-muted)',
    link: 'var(--ui-dark-text-link)',
    disabled: 'var(--ui-dark-text-disabled)',
    danger: 'var(--ui-dark-intent-danger-fg)',
    onDanger: 'var(--ui-dark-text-on-danger-subtle)',
    frame: 'var(--ui-dark-bg-surface)',
    well: 'var(--ui-dark-bg-elevated)',
    wellDrag: 'var(--ui-dark-bg-accent-subtle)',
    wellDanger: 'var(--ui-dark-intent-danger-bg)',
    edge: 'var(--ui-dark-border-subtle)',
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
const CAPTION = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-caption)',
  fontWeight: 'var(--ui-text-caption-weight)' as never,
  lineHeight: 'var(--ui-text-caption-leading)',
  letterSpacing: 'var(--ui-text-caption-tracking)',
};

// The label and the constraints start where an Input's text does.
const LANE = 'calc(1.5px + var(--ui-field-lg-inset) + var(--ui-field-shape-inset))';

// Griddy Upload and Alert Circle.
const UPLOAD = 'M11.25 16.5V5.31L7.53 9.03 6.47 7.97l4.645-4.645a1.258 1.258 0 0 1 1.77 0L17.53 7.97l-1.06 1.06-3.72-3.72V16.5h-1.5Zm8.25 1.75V15.5H21v2.75A2.755 2.755 0 0 1 18.25 21H5.75A2.755 2.755 0 0 1 3 18.25V15.5h1.5v2.75c0 .69.56 1.25 1.25 1.25h12.5c.69 0 1.25-.56 1.25-1.25Z';
const ALERT = 'M12 22C6.485 22 2 17.515 2 12S6.485 2 12 2s10 4.485 10 10-4.485 10-10 10Zm0-18.5c-4.685 0-8.5 3.815-8.5 8.5 0 4.685 3.815 8.5 8.5 8.5 4.685 0 8.5-3.815 8.5-8.5 0-4.685-3.815-8.5-8.5-8.5Zm.75 10V8h-1.5v5.5h1.5ZM13 16a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z';

export default function ImageUpload({
  label = 'Cover image',
  status = 'empty',
  helperText = 'PNG or JPG · max 10 MB · at least 800px wide',
  errorText = '',
  errorDetail = '',
  prompt = 'Drag an image here or',
  browseLabel = 'browse',
  busyText = 'Uploading',
  isLabelHidden = false,
  isDisabled = false,
  state = 'rest',
  scheme = 'light',
  preview,
  actions,
}: {
  label?: string;
  /** Attached shows Preview. Error text makes it rejected. */
  status?: 'empty' | 'busy' | 'attached' | 'rejected';
  /** The constraints, or what is attached. Empty hides it. In code, leave it out. */
  helperText?: string;
  /** What was wrong with the file. Empty hides it. In code, leave it out. */
  errorText?: string;
  /** What to do about it, under the error. Empty hides it. */
  errorDetail?: string;
  prompt?: string;
  browseLabel?: string;
  busyText?: string;
  isLabelHidden?: boolean;
  isDisabled?: boolean;
  /** Paper only. Dragging has a file over the field. Focus is on Browse. */
  state?: 'rest' | 'focus' | 'dragging';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
  /** The attached picture, such as an image in its ratio. */
  preview?: JSX.Element[];
  /** Buttons under the field, such as Replace and Remove. */
  actions?: JSX.Element[];
}) {
  const c = COLOR[scheme];
  const shown = errorText !== '' ? 'rejected' : status;
  const isDragging = state === 'dragging' && !isDisabled;
  const isRejected = shown === 'rejected';

  return (
    <div layer-name="Image upload" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', flexShrink: 0, width: '100%', gap: 'var(--ui-space-sm)' }}>
      {!isLabelHidden && (
        <span layer-name="Label" style={{ ...LABEL_MD, paddingInline: LANE, color: c.label }}>
          {label}
        </span>
      )}
      <div
        layer-name="Dropzone"
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          boxSizing: 'border-box',
          width: '100%',
          minHeight: 152,
          gap: 'var(--ui-space-sm)',
          padding: 'var(--ui-space-sm)',
          border: '1.5px solid ' + (isDragging ? c.edgeFocus : isRejected ? c.danger : c.edge),
          borderRadius: 'var(--ui-radius-lg)',
          backgroundColor: c.frame,
        }}
      >
        {shown === 'attached' ? (
          <div layer-name="Preview" style={{ display: 'flex', flexDirection: 'column', width: '100%' }}>
            {preview}
          </div>
        ) : (
          <div
            layer-name="Well"
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              alignSelf: 'stretch',
              flexGrow: 1,
              boxSizing: 'border-box',
              gap: 'var(--ui-space-sm)',
              padding: 'var(--ui-space-sm)',
              borderRadius: 'var(--ui-radius-md)',
              backgroundColor: isDragging ? c.wellDrag : isRejected ? c.wellDanger : c.well,
            }}
          >
            {shown === 'empty' && (
              <svg layer-name="Upload" width="16" height="16" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
                <path fillRule="evenodd" clipRule="evenodd" d={UPLOAD} style={{ fill: c.label }} />
              </svg>
            )}
            {shown === 'empty' && (
              <div layer-name="Prompt" style={{ display: 'flex', alignItems: 'center', gap: 'var(--ui-space-xs)' }}>
                <span layer-name="Prompt text" style={{ ...LABEL_MD, color: c.label }}>
                  {prompt}
                </span>
                <span
                  layer-name="Browse"
                  style={{
                    ...LABEL_MD,
                    fontWeight: 'var(--ui-weight-semibold)' as never,
                    borderRadius: 'var(--ui-radius-sm)',
                    color: isDisabled ? c.disabled : c.link,
                    textDecoration: isDisabled ? 'none' : 'underline',
                    ...(state === 'focus' && !isDisabled ? { boxShadow: '0 0 0 2px ' + c.gap + ', 0 0 0 4px ' + c.focus } : {}),
                  }}
                >
                  {browseLabel}
                </span>
              </div>
            )}
            {shown === 'busy' && (
              <svg layer-name="Spinner" width="16" height="16" viewBox="0 0 16 16" fill="none" strokeWidth="1.5" style={{ flexShrink: 0 }}>
                <circle cx="8" cy="8" r="7.25" stroke={c.edge} />
                <path d="M2.87 2.87a7.25 7.25 0 0 1 10.26 0" stroke={c.label} />
              </svg>
            )}
            {shown === 'busy' && (
              <span layer-name="Busy text" style={{ ...LABEL_MD, color: c.label }}>
                {busyText}
              </span>
            )}
            {isRejected && (
              <svg layer-name="Alert" width="16" height="16" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
                <path fillRule="evenodd" clipRule="evenodd" d={ALERT} style={{ fill: c.danger }} />
              </svg>
            )}
            {isRejected && (
              <span layer-name="Error" style={{ ...LABEL_MD, textAlign: 'center', color: c.onDanger }}>
                {errorText}
              </span>
            )}
            {isRejected && errorDetail !== '' && (
              <span layer-name="Error detail" style={{ ...CAPTION, textAlign: 'center', color: c.onDanger }}>
                {errorDetail}
              </span>
            )}
          </div>
        )}
      </div>
      {actions && (
        <div layer-name="Actions" style={{ display: 'flex', alignItems: 'center', gap: 'var(--ui-space-sm)' }}>
          {actions}
        </div>
      )}
      {helperText !== '' && (
        <span layer-name="Helper" style={{ ...CAPTION, paddingInline: LANE, color: isRejected ? c.danger : c.muted }}>
          {helperText}
        </span>
      )}
    </div>
  );
}
