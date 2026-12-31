// ChatTasks as a Paper component: a view of chat-tasks.tsx (ADR 0034), not
// distributed. In code the tasks are an array; here they are layers.
import Button from '../button/button.paper.tsx';
import StatusMatrix from '../status-matrix/status-matrix.paper.tsx';
import ChatTask from './chat-tasks-task.paper.tsx';

const COLOR = {
  light: {
    fill: 'var(--ui-bg-elevated)',
    hover: 'var(--ui-bg-hover)',
    focus: 'var(--ui-border-focus)',
    primary: 'var(--ui-text-primary)',
    muted: 'var(--ui-text-muted)',
    success: 'var(--ui-intent-success-fg)',
  },
  dark: {
    fill: 'var(--ui-dark-bg-elevated)',
    hover: 'var(--ui-dark-bg-hover)',
    focus: 'var(--ui-dark-border-focus)',
    primary: 'var(--ui-dark-text-primary)',
    muted: 'var(--ui-dark-text-muted)',
    success: 'var(--ui-dark-intent-success-fg)',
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

// Griddy ListBulleted.
const LIST =
  'M6 5.75a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0ZM9 5h12v1.5H9V5Zm0 6.25h12v1.5H9v-1.5Zm12 6.25H9V19h12v-1.5Zm-16.5-4a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3ZM6 18.25a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Z';
// Griddy CheckCircle.
const COMPLETE =
  'M2 12c0 5.515 4.485 10 10 10s10-4.485 10-10S17.515 2 12 2 2 6.485 2 12Zm1.5 0c0-4.685 3.815-8.5 8.5-8.5 4.685 0 8.5 3.815 8.5 8.5 0 4.685-3.815 8.5-8.5 8.5-4.685 0-8.5-3.815-8.5-8.5Zm6.115 3.175c.245.245.565.365.885.365.32 0 .64-.12.885-.365L17.28 9.28l-1.06-1.06-5.72 5.72-2.22-2.22-1.06 1.06 2.395 2.395Z';
// Griddy MinusCircle.
const STOPPED =
  'M2 12c0 5.515 4.485 10 10 10s10-4.485 10-10S17.515 2 12 2 2 6.485 2 12Zm1.5 0c0-4.685 3.815-8.5 8.5-8.5 4.685 0 8.5 3.815 8.5 8.5 0 4.685-3.815 8.5-8.5 8.5-4.685 0-8.5-3.815-8.5-8.5Zm4-.75h9v1.5h-9v-1.5Z';
// Griddy ChevronDown.
const CHEVRON =
  'M12 16.54c-.32 0-.64-.12-.885-.365L3.97 9.03l1.06-1.06L12 14.94l6.97-6.97 1.06 1.06-7.145 7.145a1.245 1.245 0 0 1-.885.365Z';

export default function ChatTasks({
  status = 'running',
  label = 'Launch post',
  count = '1 of 3',
  isOpen = true,
  currentLabel = '',
  runLabel = 'Start',
  changeLabel = '',
  footnote = '',
  state = 'rest',
  scheme = 'light',
  tasks = [
    <ChatTask key="1" scheme={scheme} status="done" label="Read the launch notes" />,
    <ChatTask key="2" scheme={scheme} status="current" label="Draft the post" />,
    <ChatTask key="3" scheme={scheme} status="pending" label="Pick a picture" />,
  ],
}: {
  /** Proposed waits for a yes, with a button under the tasks. The others fold. */
  status?: 'proposed' | 'running' | 'complete' | 'stopped';
  label?: string;
  count?: string;
  /** Not on a proposed plan, which is always open. */
  isOpen?: boolean;
  /** The task in progress. It replaces the label while a running plan is folded; code finds it. */
  currentLabel?: string;
  /** Proposed only. */
  runLabel?: string;
  /** Proposed only. Empty hides the button; in code, leave it out. */
  changeLabel?: string;
  /** Proposed only. Empty hides it; in code, leave it out. */
  footnote?: string;
  /** Paper only. The header's, which opens and folds the list. */
  state?: 'rest' | 'hover' | 'focus';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
  /** Chat tasks, or Proposed tasks in a proposed plan. */
  tasks?: JSX.Element[];
}) {
  const c = COLOR[scheme];
  const isProposed = status === 'proposed';
  const isFolded = !isProposed && !isOpen;
  const glyph = isFolded && status === 'complete' ? COMPLETE : isFolded && status === 'stopped' ? STOPPED : LIST;

  return (
    <div
      layer-name="Chat tasks"
      style={{
        display: 'flex',
        flexDirection: 'column',
        boxSizing: 'border-box',
        width: '100%',
        gap: 'var(--ui-space-xs)',
        padding: 'var(--ui-space-sm)',
        borderRadius: 'var(--ui-radius-lg)',
        backgroundColor: c.fill,
      }}
    >
      <div
        layer-name="Header"
        style={{
          display: 'flex',
          flexShrink: 0,
          alignItems: 'center',
          boxSizing: 'border-box',
          width: '100%',
          height: 32,
          gap: 'var(--ui-space-sm)',
          paddingInline: 'var(--ui-space-md)',
          borderRadius: 'var(--ui-radius-md)',
          backgroundColor: !isProposed && state === 'hover' ? c.hover : 'transparent',
          ...(!isProposed && state === 'focus' ? { outline: '2px solid ' + c.focus, outlineOffset: '2px' } : {}),
        }}
      >
        {isFolded && status === 'running' ? (
          <StatusMatrix scheme={scheme} />
        ) : (
          <svg layer-name="Glyph" width="16" height="16" viewBox="0 0 24 24" fill={isFolded && status === 'complete' ? c.success : c.muted} style={{ flexShrink: 0 }}>
            <path d={glyph} fillRule="evenodd" />
          </svg>
        )}
        <span
          layer-name="Title"
          style={{ ...LABEL_MD, flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: c.primary }}
        >
          {isFolded && status === 'running' && currentLabel !== '' ? currentLabel : label}
        </span>
        <span layer-name="Count" style={{ ...CAPTION, flexShrink: 0, fontVariantNumeric: 'tabular-nums', color: c.muted }}>
          {count}
        </span>
        {!isProposed && (
          <svg layer-name="Chevron" width="12" height="12" viewBox="0 0 24 24" fill={c.muted} style={{ flexShrink: 0 }}>
            <path d={CHEVRON} transform={isOpen ? 'rotate(180 12 12)' : 'rotate(0 12 12)'} />
          </svg>
        )}
      </div>
      {!isFolded && (
        <div layer-name="Tasks" style={{ display: 'flex', flexDirection: 'column' }}>
          {tasks}
        </div>
      )}
      {isProposed && (
        <div
          layer-name="Footer"
          style={{ display: 'flex', alignItems: 'center', gap: 'var(--ui-space-sm)', paddingInline: 'var(--ui-space-sm)', paddingTop: 'var(--ui-space-sm)', paddingBottom: 'var(--ui-space-xs)' }}
        >
          <Button scheme={scheme}>{runLabel}</Button>
          {changeLabel !== '' && (
            <Button variant="secondary" scheme={scheme}>
              {changeLabel}
            </Button>
          )}
          {footnote !== '' && (
            <p layer-name="Footnote" style={{ ...CAPTION, flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, margin: 0, textAlign: 'right', color: c.muted }}>
              {footnote}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
