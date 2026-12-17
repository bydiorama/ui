// One card of an activity ChatProgress as a Paper component: a view of
// chat-progress.tsx (ADR 0034), not distributed. In code the activities are an array.
const COLOR = {
  light: {
    fill: 'var(--ui-bg-elevated)',
    verb: 'var(--ui-text-secondary)',
    detail: 'var(--ui-text-muted)',
  },
  dark: {
    fill: 'var(--ui-dark-bg-elevated)',
    verb: 'var(--ui-dark-text-secondary)',
    detail: 'var(--ui-dark-text-muted)',
  },
};

const LABEL_MD = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-label-md)',
  fontWeight: 'var(--ui-text-label-md-weight)' as never,
  lineHeight: 'var(--ui-text-label-md-leading)',
  letterSpacing: 'var(--ui-text-label-md-tracking)',
};
const BODY_SM = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-body-sm)',
  fontWeight: 'var(--ui-text-body-sm-weight)' as never,
  lineHeight: 'var(--ui-text-body-sm-leading)',
  letterSpacing: 'var(--ui-text-body-sm-tracking)',
};

export default function ProgressActivity({
  verb = 'Searched',
  detail = 'the brand library for launch photos',
  scheme = 'light',
}: {
  verb?: string;
  detail?: string;
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
}) {
  const c = COLOR[scheme];

  return (
    <div
      layer-name="Progress activity"
      style={{
        display: 'flex',
        alignItems: 'center',
        boxSizing: 'border-box',
        width: '100%',
        gap: 'var(--ui-space-sm)',
        paddingInline: 'var(--ui-space-md)',
        paddingBlock: 'var(--ui-space-sm)',
        borderRadius: 'var(--ui-radius-md)',
        backgroundColor: c.fill,
      }}
    >
      <span layer-name="Verb" style={{ ...LABEL_MD, flexShrink: 0, color: c.verb }}>
        {verb}
      </span>
      <span
        layer-name="Detail"
        style={{ ...BODY_SM, flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: c.detail }}
      >
        {detail}
      </span>
    </div>
  );
}
