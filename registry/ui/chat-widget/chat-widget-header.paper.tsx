// ChatWidget.Header as a Paper component: a view of chat-widget.tsx (ADR 0034),
// not distributed.
const INK = { light: 'var(--ui-text-primary)', dark: 'var(--ui-dark-text-primary)' };

const LABEL_MD = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-label-md)',
  fontWeight: 'var(--ui-text-label-md-weight)' as never,
  lineHeight: 'var(--ui-text-label-md-leading)',
  letterSpacing: 'var(--ui-text-label-md-tracking)',
};

export default function ChatWidgetHeader({
  name = 'LinkedIn post',
  scheme = 'light',
  icon,
  chip,
}: {
  name?: string;
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
  /** 16px, before the name. */
  icon?: JSX.Element;
  /** A Badge, at the end. */
  chip?: JSX.Element;
}) {
  return (
    <div
      layer-name="Chat widget header"
      style={{
        display: 'flex',
        alignItems: 'center',
        boxSizing: 'border-box',
        width: '100%',
        gap: 'var(--ui-space-sm)',
        paddingInline: 'var(--ui-space-md)',
        paddingTop: 'var(--ui-space-xs)',
      }}
    >
      {icon}
      <p
        layer-name="Name"
        style={{ ...LABEL_MD, flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: INK[scheme] }}
      >
        {name}
      </p>
      {chip}
    </div>
  );
}
