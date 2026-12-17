// ChatRunMark as a Paper component: a view of chat-run-dock.tsx (ADR 0034), not
// distributed.
import Button from '../button/button.paper.tsx';

const COLOR = {
  light: {
    secondary: 'var(--ui-text-secondary)',
    muted: 'var(--ui-text-muted)',
    success: 'var(--ui-intent-success-fg)',
    danger: 'var(--ui-intent-danger-fg)',
  },
  dark: {
    secondary: 'var(--ui-dark-text-secondary)',
    muted: 'var(--ui-dark-text-muted)',
    success: 'var(--ui-dark-intent-success-fg)',
    danger: 'var(--ui-dark-intent-danger-fg)',
  },
};

const BODY_SM = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-body-sm)',
  fontWeight: 'var(--ui-text-body-sm-weight)' as never,
  lineHeight: 'var(--ui-text-body-sm-leading)',
  letterSpacing: 'var(--ui-text-body-sm-tracking)',
};

// Griddy ArrowUpRight.
const STARTED =
  'M18.75 4H9.5v1.5h7.94L3.97 18.97l1.06 1.06L18.5 6.56v7.94H20V5.25C20 4.56 19.44 4 18.75 4Z';
// Griddy CheckCircle.
const FINISHED =
  'M2 12c0 5.515 4.485 10 10 10s10-4.485 10-10S17.515 2 12 2 2 6.485 2 12Zm1.5 0c0-4.685 3.815-8.5 8.5-8.5 4.685 0 8.5 3.815 8.5 8.5 0 4.685-3.815 8.5-8.5 8.5-4.685 0-8.5-3.815-8.5-8.5Zm6.115 3.175c.245.245.565.365.885.365.32 0 .64-.12.885-.365L17.28 9.28l-1.06-1.06-5.72 5.72-2.22-2.22-1.06 1.06 2.395 2.395Z';
// Griddy CloseCircle.
const FAILED =
  'M2 12C2 6.485 6.485 2 12 2s10 4.485 10 10-4.485 10-10 10S2 17.515 2 12Zm1.5 0c0 4.685 3.815 8.5 8.5 8.5 4.685 0 8.5-3.815 8.5-8.5 0-4.685-3.815-8.5-8.5-8.5-4.685 0-8.5 3.815-8.5 8.5Zm8.5-1.06 3.22-3.22 1.06 1.06L13.06 12l3.22 3.22-1.06 1.06L12 13.06l-3.22 3.22-1.06-1.06L10.94 12 7.72 8.78l1.06-1.06L12 10.94Z';
// Griddy MinusCircle.
const STOPPED =
  'M2 12c0 5.515 4.485 10 10 10s10-4.485 10-10S17.515 2 12 2 2 6.485 2 12Zm1.5 0c0-4.685 3.815-8.5 8.5-8.5 4.685 0 8.5 3.815 8.5 8.5 0 4.685-3.815 8.5-8.5 8.5-4.685 0-8.5-3.815-8.5-8.5Zm4-.75h9v1.5h-9v-1.5Z';

const MARK = {
  started: { path: STARTED, glyph: 'muted', line: 'muted' },
  finished: { path: FINISHED, glyph: 'success', line: 'secondary' },
  failed: { path: FAILED, glyph: 'danger', line: 'danger' },
  stopped: { path: STOPPED, glyph: 'muted', line: 'muted' },
} as const;

export default function ChatRunMark({
  kind = 'finished',
  label = 'Research finished',
  detail = '12 sources',
  actionLabel = '',
  retryLabel = '',
  scheme = 'light',
}: {
  kind?: 'started' | 'finished' | 'failed' | 'stopped';
  label?: string;
  /** After the label. Empty hides it; in code, leave it out. */
  detail?: string;
  /** Finished only. Empty hides the button; in code, leave it out. */
  actionLabel?: string;
  /** Failed only. Empty hides the button; in code, leave it out. */
  retryLabel?: string;
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
}) {
  const c = COLOR[scheme];
  const mark = MARK[kind];

  return (
    <div layer-name="Chat run mark" style={{ display: 'flex', alignItems: 'center', boxSizing: 'border-box', width: '100%', minHeight: 32, gap: 'var(--ui-space-sm)' }}>
      <svg layer-name="Glyph" width="16" height="16" viewBox="0 0 24 24" fill={c[mark.glyph]} style={{ flexShrink: 0 }}>
        <path d={mark.path} fillRule="evenodd" />
      </svg>
      <p layer-name="Line" style={{ ...BODY_SM, flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, margin: 0, color: c[mark.line] }}>
        <span layer-name="Label" style={kind === 'finished' ? { fontWeight: 'var(--ui-weight-bold)' as never } : {}}>
          {label}
        </span>
        {detail !== '' && <span layer-name="Detail">{' · ' + detail}</span>}
      </p>
      {kind === 'finished' && actionLabel !== '' && (
        <Button variant="secondary" scheme={scheme}>
          {actionLabel}
        </Button>
      )}
      {kind === 'failed' && retryLabel !== '' && (
        <Button variant="ghost" size="sm" scheme={scheme}>
          {retryLabel}
        </Button>
      )}
    </div>
  );
}
