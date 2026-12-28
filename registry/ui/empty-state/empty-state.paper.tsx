// EmptyState as a Paper component: a view of empty-state.tsx (ADR 0034), not distributed.
const COLOR = {
  light: {
    well: 'var(--ui-bg-sunken)',
    title: 'var(--ui-text-secondary)',
    description: 'var(--ui-text-muted)',
  },
  dark: {
    well: 'var(--ui-dark-bg-sunken)',
    title: 'var(--ui-dark-text-secondary)',
    description: 'var(--ui-dark-text-muted)',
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

export default function EmptyState({
  title = 'No files yet',
  description = 'Files you upload appear here.',
  scheme = 'light',
  icon,
  action,
}: {
  title?: string;
  description?: string;
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
  /** 16px, in the secondary ink. */
  icon?: JSX.Element;
  /** One Button. */
  action?: JSX.Element;
}) {
  const c = COLOR[scheme];

  return (
    <div
      layer-name="Empty state"
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 'var(--ui-space-lg)',
        padding: 'var(--ui-space-lg)',
      }}
    >
      <div layer-name="Prompt" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 'var(--ui-space-sm)' }}>
        {icon && (
          <span
            layer-name="Icon"
            style={{
              display: 'flex',
              flexShrink: 0,
              alignItems: 'center',
              justifyContent: 'center',
              width: 32,
              height: 32,
              borderRadius: 'var(--ui-radius-md)',
              backgroundColor: c.well,
            }}
          >
            {icon}
          </span>
        )}
        <p layer-name="Title" style={{ ...LABEL_MD, margin: 0, textAlign: 'center', color: c.title }}>
          {title}
        </p>
        {description && (
          <p layer-name="Description" style={{ ...CAPTION, margin: 0, textAlign: 'center', color: c.description }}>
            {description}
          </p>
        )}
      </div>
      {action}
    </div>
  );
}
