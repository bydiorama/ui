// One run in ChatRunDock as a Paper component: a view of chat-run-dock.tsx (ADR
// 0034), not distributed. In code the runs are an array.
import Button from '../button/button.paper.tsx';
import StatusMatrix from '../status-matrix/status-matrix.paper.tsx';

const COLOR = {
  light: {
    name: 'var(--ui-text-secondary)',
    muted: 'var(--ui-text-muted)',
  },
  dark: {
    name: 'var(--ui-dark-text-secondary)',
    muted: 'var(--ui-dark-text-muted)',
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
const CAPTION = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-caption)',
  fontWeight: 'var(--ui-text-caption-weight)' as never,
  lineHeight: 'var(--ui-text-caption-leading)',
  letterSpacing: 'var(--ui-text-caption-tracking)',
};
const ONE_LINE = { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } as const;

// Griddy SquareRounded.
const STOP =
  'M18.25 21H5.75A2.755 2.755 0 0 1 3 18.25V5.75A2.755 2.755 0 0 1 5.75 3h12.5A2.755 2.755 0 0 1 21 5.75v12.5A2.755 2.755 0 0 1 18.25 21ZM5.75 4.5c-.69 0-1.25.56-1.25 1.25v12.5c0 .69.56 1.25 1.25 1.25h12.5c.69 0 1.25-.56 1.25-1.25V5.75c0-.69-.56-1.25-1.25-1.25H5.75Z';

export default function ChatRun({
  name = 'Research',
  activity = 'Reading 12 sources',
  elapsed = '0:42',
  value = '',
  max = 100,
  hasStop = true,
  scheme = 'light',
}: {
  name?: string;
  /** What it is doing now. */
  activity?: string;
  /** The time so far. Its place stays when it is empty. */
  elapsed?: string;
  /** How far it is, as in 48. Empty when nobody knows; in code, leave it out. */
  value?: string;
  /** Only with a value. */
  max?: number;
  /** In code the dock has it when onStopAction is set. */
  hasStop?: boolean;
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
}) {
  const c = COLOR[scheme];

  return (
    <div
      layer-name="Chat run"
      style={{ display: 'flex', alignItems: 'center', boxSizing: 'border-box', width: '100%', gap: 'var(--ui-space-sm)', paddingLeft: 'var(--ui-space-md)', paddingRight: 'var(--ui-space-xs)' }}
    >
      <StatusMatrix scheme={scheme} size="sm" status={value === '' ? 'working' : 'progress'} value={Number(value)} max={max} />
      <span layer-name="Name" style={{ ...LABEL_MD, ...ONE_LINE, minWidth: 0, color: c.name }}>
        {name}
      </span>
      <span layer-name="Activity" style={{ ...BODY_SM, ...ONE_LINE, flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, color: c.muted }}>
        {activity}
      </span>
      <span
        layer-name="Clock"
        style={{ ...CAPTION, display: 'flex', flexShrink: 0, alignItems: 'center', justifyContent: 'flex-end', width: 40, height: 32, fontVariantNumeric: 'tabular-nums', textAlign: 'right', color: c.muted }}
      >
        {elapsed}
      </span>
      {hasStop && (
        <Button
          variant="ghost"
          size="sm"
          isIconOnly
          scheme={scheme}
          icon={
            <svg layer-name="Stop" width="16" height="16" viewBox="0 0 24 24" fill={c.name}>
              <path d={STOP} />
            </svg>
          }
        />
      )}
    </div>
  );
}
