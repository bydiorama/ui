// A chip under a step of ChatProgress as a Paper component: a view of
// chat-progress.tsx (ADR 0034), not distributed. In code the chips are an array.
const COLOR = {
  light: {
    fill: 'var(--ui-bg-elevated)',
    ink: 'var(--ui-text-muted)',
  },
  dark: {
    fill: 'var(--ui-dark-bg-elevated)',
    ink: 'var(--ui-dark-text-muted)',
  },
};

const LABEL_SM = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-label-sm)',
  fontWeight: 'var(--ui-text-label-sm-weight)' as never,
  lineHeight: 'var(--ui-text-label-sm-leading)',
  letterSpacing: 'var(--ui-text-label-sm-tracking)',
};

export default function ProgressChip({
  label = 'launch-notes.pdf',
  scheme = 'light',
  icon,
}: {
  label?: string;
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
  /** 12px, before the label. */
  icon?: JSX.Element;
}) {
  const c = COLOR[scheme];

  return (
    <span
      layer-name="Progress chip"
      style={{
        display: 'flex',
        flexShrink: 0,
        alignItems: 'center',
        gap: 'var(--ui-space-xs)',
        paddingInline: 6,
        paddingBlock: 2,
        borderRadius: 'var(--ui-radius-sm)',
        backgroundColor: c.fill,
      }}
    >
      {icon}
      <span layer-name="Label" style={{ ...LABEL_SM, color: c.ink }}>
        {label}
      </span>
    </span>
  );
}
