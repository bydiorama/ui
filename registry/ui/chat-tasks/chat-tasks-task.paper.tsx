// One task in a running ChatTasks as a Paper component: a view of chat-tasks.tsx
// (ADR 0034), not distributed. In code the tasks are an array. A plan that waits
// for a yes has Proposed tasks instead.
import Badge from '../badge/badge.paper.tsx';
import Button from '../button/button.paper.tsx';
import StatusMatrix from '../status-matrix/status-matrix.paper.tsx';

const COLOR = {
  light: {
    primary: 'var(--ui-text-primary)',
    secondary: 'var(--ui-text-secondary)',
    muted: 'var(--ui-text-muted)',
    success: 'var(--ui-intent-success-fg)',
    warning: 'var(--ui-intent-warning-fg)',
    danger: 'var(--ui-intent-danger-fg)',
    edge: 'var(--ui-border-default)',
  },
  dark: {
    primary: 'var(--ui-dark-text-primary)',
    secondary: 'var(--ui-dark-text-secondary)',
    muted: 'var(--ui-dark-text-muted)',
    success: 'var(--ui-dark-intent-success-fg)',
    warning: 'var(--ui-dark-intent-warning-fg)',
    danger: 'var(--ui-dark-intent-danger-fg)',
    edge: 'var(--ui-dark-border-default)',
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

// Griddy CheckCircle.
const DONE =
  'M2 12c0 5.515 4.485 10 10 10s10-4.485 10-10S17.515 2 12 2 2 6.485 2 12Zm1.5 0c0-4.685 3.815-8.5 8.5-8.5 4.685 0 8.5 3.815 8.5 8.5 0 4.685-3.815 8.5-8.5 8.5-4.685 0-8.5-3.815-8.5-8.5Zm6.115 3.175c.245.245.565.365.885.365.32 0 .64-.12.885-.365L17.28 9.28l-1.06-1.06-5.72 5.72-2.22-2.22-1.06 1.06 2.395 2.395Z';
// Griddy CloseCircle.
const FAILED =
  'M2 12C2 6.485 6.485 2 12 2s10 4.485 10 10-4.485 10-10 10S2 17.515 2 12Zm1.5 0c0 4.685 3.815 8.5 8.5 8.5 4.685 0 8.5-3.815 8.5-8.5 0-4.685-3.815-8.5-8.5-8.5-4.685 0-8.5 3.815-8.5 8.5Zm8.5-1.06 3.22-3.22 1.06 1.06L13.06 12l3.22 3.22-1.06 1.06L12 13.06l-3.22 3.22-1.06-1.06L10.94 12 7.72 8.78l1.06-1.06L12 10.94Z';
// Griddy MinusCircle.
const SKIPPED =
  'M2 12c0 5.515 4.485 10 10 10s10-4.485 10-10S17.515 2 12 2 2 6.485 2 12Zm1.5 0c0-4.685 3.815-8.5 8.5-8.5 4.685 0 8.5 3.815 8.5 8.5 0 4.685-3.815 8.5-8.5 8.5-4.685 0-8.5-3.815-8.5-8.5Zm4-.75h9v1.5h-9v-1.5Z';

const LABEL_INK = { done: 'muted', current: 'primary', pending: 'secondary', needsYou: 'primary', failed: 'danger', skipped: 'muted' } as const;

export default function ChatTask({
  label = 'Draft the post',
  status = 'current',
  activity = '',
  needsYouLabel = 'Needs you',
  reason = 'Could not reach the server',
  retryLabel = 'Try again',
  skippedLabel = 'Skipped',
  isNew = false,
  newLabel = 'New',
  scheme = 'light',
}: {
  label?: string;
  status?: 'done' | 'current' | 'pending' | 'needsYou' | 'failed' | 'skipped';
  /** Current only. A second line. Empty hides it; in code, leave it out. */
  activity?: string;
  /** Needs you only. */
  needsYouLabel?: string;
  /** Failed only. It replaces the label. */
  reason?: string;
  /** Failed only. Empty hides the button; in code, leave it out. */
  retryLabel?: string;
  /** Skipped only. */
  skippedLabel?: string;
  isNew?: boolean;
  /** Only when it is new. */
  newLabel?: string;
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
}) {
  const c = COLOR[scheme];
  const hasActivity = status === 'current' && activity !== '';
  const hasRetry = status === 'failed' && retryLabel !== '';

  return (
    <div
      layer-name="Chat task"
      style={{
        display: 'flex',
        alignItems: hasActivity ? 'flex-start' : 'center',
        boxSizing: 'border-box',
        width: '100%',
        minHeight: 32,
        gap: 'var(--ui-space-sm)',
        paddingBlock: hasActivity ? 'var(--ui-space-sm)' : 'var(--ui-space-xs)',
        paddingLeft: 'var(--ui-space-md)',
        paddingRight: hasRetry ? 'var(--ui-space-xs)' : 'var(--ui-space-md)',
      }}
    >
      {status === 'current' && <StatusMatrix scheme={scheme} />}
      {(status === 'pending' || status === 'needsYou') && (
        <div
          layer-name="Ring"
          style={{ flexShrink: 0, boxSizing: 'border-box', width: 16, height: 16, border: '1.5px solid ' + (status === 'needsYou' ? c.warning : c.edge), borderRadius: 'var(--ui-radius-full)' }}
        />
      )}
      {(status === 'done' || status === 'failed' || status === 'skipped') && (
        <svg layer-name="Glyph" width="16" height="16" viewBox="0 0 24 24" fill={status === 'done' ? c.success : status === 'failed' ? c.danger : c.muted} style={{ flexShrink: 0 }}>
          <path d={status === 'done' ? DONE : status === 'failed' ? FAILED : SKIPPED} fillRule="evenodd" />
        </svg>
      )}
      <div layer-name="Text" style={{ display: 'flex', flexDirection: 'column', flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0 }}>
        <span
          layer-name="Label"
          style={{
            ...(status === 'needsYou' ? LABEL_MD : BODY_SM),
            ...(status === 'failed' ? ({ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } as const) : {}),
            color: c[LABEL_INK[status]],
          }}
        >
          {status === 'failed' ? reason : label}
        </span>
        {hasActivity && (
          <span layer-name="Activity" style={{ ...CAPTION, color: c.muted }}>
            {activity}
          </span>
        )}
      </div>
      {status === 'needsYou' && (
        <Badge scheme={scheme} intent="warning">
          {needsYouLabel}
        </Badge>
      )}
      {status === 'skipped' && (
        <span layer-name="Note" style={{ ...CAPTION, flexShrink: 0, color: c.muted }}>
          {skippedLabel}
        </span>
      )}
      {isNew && (
        <Badge scheme={scheme} intent="info">
          {newLabel}
        </Badge>
      )}
      {hasRetry && (
        <Button variant="ghost" size="sm" scheme={scheme}>
          {retryLabel}
        </Button>
      )}
    </div>
  );
}
