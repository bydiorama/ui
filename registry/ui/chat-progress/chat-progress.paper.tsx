// ChatProgress as a Paper component: a view of chat-progress.tsx (ADR 0034), not
// distributed. In code the steps, lanes and activities are arrays; here they are
// layers, and each form draws its own.
import Button from '../button/button.paper.tsx';
import Progress from '../progress/progress.paper.tsx';
import StatusMatrix from '../status-matrix/status-matrix.paper.tsx';
import ProgressActivity from './chat-progress-activity.paper.tsx';
import ProgressLane from './chat-progress-lane.paper.tsx';
import ProgressStep from './chat-progress-step.paper.tsx';

const COLOR = {
  light: {
    ground: 'var(--ui-bg-base)',
    rail: 'var(--ui-border-default)',
    focus: 'var(--ui-border-focus)',
    secondary: 'var(--ui-text-secondary)',
    muted: 'var(--ui-text-muted)',
    success: 'var(--ui-intent-success-fg)',
    warning: 'var(--ui-intent-warning-fg)',
    danger: 'var(--ui-intent-danger-fg)',
  },
  dark: {
    ground: 'var(--ui-dark-bg-base)',
    rail: 'var(--ui-dark-border-default)',
    focus: 'var(--ui-dark-border-focus)',
    secondary: 'var(--ui-dark-text-secondary)',
    muted: 'var(--ui-dark-text-muted)',
    success: 'var(--ui-dark-intent-success-fg)',
    warning: 'var(--ui-dark-intent-warning-fg)',
    danger: 'var(--ui-dark-intent-danger-fg)',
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
const FILL = { flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0 };

// Griddy CheckCircle.
const DONE =
  'M2 12c0 5.515 4.485 10 10 10s10-4.485 10-10S17.515 2 12 2 2 6.485 2 12Zm1.5 0c0-4.685 3.815-8.5 8.5-8.5 4.685 0 8.5 3.815 8.5 8.5 0 4.685-3.815 8.5-8.5 8.5-4.685 0-8.5-3.815-8.5-8.5Zm6.115 3.175c.245.245.565.365.885.365.32 0 .64-.12.885-.365L17.28 9.28l-1.06-1.06-5.72 5.72-2.22-2.22-1.06 1.06 2.395 2.395Z';
// Griddy AlertTriangle.
const WARNING =
  'M2.86 21c-.45 0-.855-.235-1.08-.625a1.23 1.23 0 0 1 0-1.25L10.915 3.14a1.25 1.25 0 0 1 2.17 0l9.14 15.99c.225.39.22.86 0 1.25-.225.39-.63.625-1.08.625L21.14 21H2.86Zm.435-1.5H20.71L12 4.26 3.29 19.5h.005Zm9.455-5V9h-1.5v5.5h1.5ZM13 17a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z';
// Griddy MinusCircle.
const STOPPED =
  'M2 12c0 5.515 4.485 10 10 10s10-4.485 10-10S17.515 2 12 2 2 6.485 2 12Zm1.5 0c0-4.685 3.815-8.5 8.5-8.5 4.685 0 8.5 3.815 8.5 8.5 0 4.685-3.815 8.5-8.5 8.5-4.685 0-8.5-3.815-8.5-8.5Zm4-.75h9v1.5h-9v-1.5Z';
// Griddy ChevronDown.
const CHEVRON =
  'M12 16.54c-.32 0-.64-.12-.885-.365L3.97 9.03l1.06-1.06L12 14.94l6.97-6.97 1.06 1.06-7.145 7.145a1.245 1.245 0 0 1-.885.365Z';

// fade-ramp.ts's two curves, as percentages, at every sixteenth of the depth.
const RAMP = {
  light: [0, 0.7, 2.1, 4.5, 8.2, 13.8, 21.3, 30.6, 41.5, 53.1, 64.4, 74.8, 83.4, 90.1, 94.9, 98.1, 100],
  dark: [0, 1, 2.8, 6, 10.8, 17.7, 26.7, 37.3, 48.8, 60.4, 71, 80.1, 87.3, 92.6, 96.3, 98.6, 100],
};

export default function ChatProgress({
  form = 'steps',
  label = 'Writing the launch post',
  who = 'Mara',
  meta = '',
  duration = '0:12',
  reasoning = '',
  value = 48,
  max = 100,
  isOpen = true,
  isComplete = false,
  receiptText = 'Finished 3 steps in 12s',
  hasFailure = false,
  stoppedText = '',
  errorText = '',
  retryLabel = '',
  stopLabel = '',
  state = 'rest',
  scheme = 'light',
  icon,
  steps = [
    <ProgressStep key="1" scheme={scheme} />,
    <ProgressStep key="2" scheme={scheme} label="Draft the post" status="current" duration="0:08" />,
    <ProgressStep key="3" scheme={scheme} label="Check it against the brand voice" status="pending" duration="" isLast />,
  ],
  lanes = [
    <ProgressLane key="1" scheme={scheme} />,
    <ProgressLane key="2" scheme={scheme} name="Images" activity="Waiting for the research" status="pending" duration="" hasSteps={false} isLast />,
  ],
  activities = [<ProgressActivity key="1" scheme={scheme} />, <ProgressActivity key="2" scheme={scheme} verb="Read" detail="launch-notes.pdf" />],
}: {
  form?: 'typing' | 'waiting' | 'thinking' | 'streaming' | 'activity' | 'steps' | 'parallel' | 'measured';
  label?: string;
  /** Typing only. The person, before the label. */
  who?: string;
  /** Parallel only. After the label, as in 3 agents. Empty hides it; in code, leave it out. */
  meta?: string;
  /** The time so far. Not on typing, activity and measured. */
  duration?: string;
  /** Thinking only. A line of text per paragraph. Empty hides it; in code, leave it out. */
  reasoning?: string;
  /** Measured only. */
  value?: number;
  /** Measured only. */
  max?: number;
  /** Folds the steps, the lanes or the reasoning under the first line. */
  isOpen?: boolean;
  /** Finished: the first line is then the receipt text. */
  isComplete?: boolean;
  receiptText?: string;
  /** Finished with a step that failed. In code it comes from the steps. */
  hasFailure?: boolean;
  /** Stopped, in these words. Empty while it is not; in code, leave it out. */
  stoppedText?: string;
  /** Failed, in these words, in place of everything else. Empty while it has not; in code, leave it out. */
  errorText?: string;
  /** The button beside the error. Empty hides it; in code, leave it out. */
  retryLabel?: string;
  /** The button on waiting, thinking and streaming. Empty hides it; in code, leave it out. */
  stopLabel?: string;
  /** Paper only. The first line's, where it folds. In code this comes from the pointer and keyboard. */
  state?: 'rest' | 'hover' | 'focus';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
  /** Thinking only. 16px, in place of the signal. */
  icon?: JSX.Element;
  /** Steps only. Progress steps. */
  steps?: JSX.Element[];
  /** Parallel only. Progress lanes. */
  lanes?: JSX.Element[];
  /** Activity only. Progress activities. */
  activities?: JSX.Element[];
}) {
  const c = COLOR[scheme];
  const run = errorText !== '' ? 'failed' : stoppedText !== '' ? 'stopped' : isComplete ? 'done' : 'running';
  const isRunning = run === 'running';
  const isOwnLine = form === 'activity' || form === 'measured';
  const hasBody = form === 'steps' || form === 'parallel' || (form === 'thinking' && reasoning !== '') || (run === 'done' && isOwnLine);
  const isSignal = form === 'waiting' || form === 'thinking' || form === 'streaming';
  const hasRail = isOpen && form === 'steps';
  const tone = run === 'stopped' ? 'stopped' : hasFailure ? 'warning' : 'done';

  const receipt = (
    <svg layer-name="Glyph" width="16" height="16" viewBox="0 0 24 24" fill={tone === 'warning' ? c.warning : tone === 'stopped' ? c.muted : c.success} style={{ flexShrink: 0 }}>
      <path d={tone === 'warning' ? WARNING : tone === 'stopped' ? STOPPED : DONE} fillRule="evenodd" />
    </svg>
  );
  const clock = (
    <span layer-name="Duration" style={{ ...CAPTION, flexShrink: 0, minWidth: 40, textAlign: 'right', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums', color: c.muted }}>
      {duration}
    </span>
  );
  const ownLine =
    form === 'activity' ? (
      <div layer-name="Activities" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--ui-space-sm)' }}>
        {activities}
      </div>
    ) : (
      <Progress scheme={scheme} size="sm" hasValueText label={label} value={value} max={max} />
    );

  let content = ownLine;
  if (form === 'typing') {
    content = (
      <div layer-name="Presence" style={{ display: 'flex', alignItems: 'center', minHeight: 16, gap: 'var(--ui-space-sm)' }}>
        <StatusMatrix scheme={scheme} status="typing" />
        <div layer-name="Presence text" style={{ ...CAPTION, ...FILL, display: 'flex', color: c.muted }}>
          <span layer-name="Who" style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {who}
          </span>
          <span layer-name="Label" style={{ flexShrink: 0, whiteSpace: 'pre' }}>
            {' ' + label}
          </span>
        </div>
      </div>
    );
  } else if (run === 'failed' || (run === 'stopped' && !hasBody) || (isRunning && !hasBody && isSignal)) {
    const button = run === 'failed' ? retryLabel : isRunning ? stopLabel : '';
    content = (
      <div layer-name="Status line" style={{ display: 'flex', alignItems: 'center', minHeight: 16, gap: 'var(--ui-space-sm)' }}>
        {isRunning && form === 'thinking' && icon ? icon : <StatusMatrix scheme={scheme} status={run === 'failed' || run === 'stopped' ? run : isSignal ? form : 'waiting'} />}
        <span
          layer-name="Status text"
          style={{ ...BODY_SM, ...(run === 'failed' ? { fontWeight: 'var(--ui-weight-medium)' as never } : {}), ...FILL, color: run === 'failed' ? c.danger : c.muted }}
        >
          {run === 'failed' ? errorText : run === 'stopped' ? stoppedText : label}
        </span>
        {isRunning && duration !== '' && clock}
        {button !== '' && (
          <div layer-name="Action" style={{ display: 'flex', flexShrink: 0, alignItems: 'center', height: 16 }}>
            <Button variant="ghost" size="sm" scheme={scheme}>
              {button}
            </Button>
          </div>
        )}
      </div>
    );
  } else if (hasBody) {
    content = (
      <div layer-name="Run" style={{ display: 'flex', flexDirection: 'column' }}>
        <div layer-name="Root" style={{ display: 'flex', gap: 'var(--ui-space-sm)' }}>
          <div
            layer-name="Node"
            style={{ display: 'flex', flexDirection: 'column', flexShrink: 0, boxSizing: 'border-box', width: 16, gap: 'var(--ui-space-xs)', paddingBottom: hasRail ? 'var(--ui-space-xs)' : 0 }}
          >
            <div layer-name="Seat" style={{ display: 'flex', flexShrink: 0, alignItems: 'center', justifyContent: 'center', width: 16, height: 16 }}>
              {!isRunning ? receipt : form === 'thinking' && icon ? icon : <StatusMatrix scheme={scheme} status={form === 'thinking' ? 'thinking' : 'working'} />}
            </div>
            {hasRail && <div layer-name="Rail" style={{ flexGrow: 1, flexBasis: 0, width: 1, minHeight: 4, marginLeft: 8, backgroundColor: c.rail }} />}
          </div>
          <div layer-name="Line place" style={{ ...FILL, paddingBottom: hasRail ? 'var(--ui-space-md)' : 0 }}>
            <div
              layer-name="Line"
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                boxSizing: 'border-box',
                width: '100%',
                gap: 'var(--ui-space-sm)',
                paddingRight: isRunning && form === 'parallel' ? 'var(--ui-space-md)' : 0,
                borderRadius: 'var(--ui-radius-sm)',
                ...(state === 'focus' ? { outline: '2px solid ' + c.focus, outlineOffset: '2px' } : {}),
              }}
            >
              {isRunning ? (
                <span layer-name="Label" style={{ ...LABEL_MD, ...FILL, color: c.secondary }}>
                  {label}
                  {form === 'parallel' && meta !== '' && (
                    <span layer-name="Meta" style={{ fontWeight: 'var(--ui-weight-regular)' as never, color: c.muted }}>
                      {' · ' + meta}
                    </span>
                  )}
                </span>
              ) : (
                <span layer-name="Receipt text" style={{ ...BODY_SM, ...FILL, color: state === 'hover' ? c.secondary : c.muted }}>
                  {run === 'stopped' ? stoppedText : receiptText}
                </span>
              )}
              {isRunning && clock}
              <div layer-name="Chevron place" style={{ display: 'flex', flexShrink: 0, alignItems: 'center', justifyContent: 'center', width: 16, height: 16 }}>
                <svg layer-name="Chevron" width="12" height="12" viewBox="0 0 24 24" fill={c.muted}>
                  <path d={CHEVRON} transform={isOpen ? 'rotate(180 12 12)' : 'rotate(0 12 12)'} />
                </svg>
              </div>
            </div>
          </div>
        </div>
        {isOpen && form === 'steps' && steps}
        {isOpen && form === 'parallel' && (
          <div layer-name="Lanes" style={{ display: 'flex', flexDirection: 'column' }}>
            <div layer-name="Rail" style={{ flexShrink: 0, width: 1, height: 4, marginLeft: 8, marginTop: 4, backgroundColor: c.rail }} />
            {lanes}
          </div>
        )}
        {isOpen && isOwnLine && ownLine}
        {isOpen && form === 'thinking' && (
          <div layer-name="Reasoning" style={{ display: 'flex', paddingTop: 'var(--ui-space-xs)' }}>
            <div layer-name="Rail" style={{ flexShrink: 0, width: 1, marginLeft: 8, marginRight: 15, backgroundColor: c.rail }} />
            <div
              layer-name="Paragraphs"
              style={{
                ...FILL,
                position: 'relative',
                display: 'flex',
                flexDirection: 'column',
                boxSizing: 'border-box',
                paddingTop: 'var(--ui-space-xs)',
                // Five lines of 1.35, the latest at the bottom.
                ...(isRunning ? { height: 'calc(6.75 * var(--ui-text-body-sm) + var(--ui-space-xs))', justifyContent: 'flex-end', overflow: 'clip' } : { gap: 'var(--ui-space-sm)' }),
              }}
            >
              {reasoning.split('\n').map((paragraph, i) => (
                <p key={i} layer-name="Paragraph" style={{ ...BODY_SM, flexShrink: 0, margin: 0, color: c.muted }}>
                  {paragraph}
                </p>
              ))}
              {isRunning && (
                <div
                  layer-name="Fade"
                  style={{
                    position: 'absolute',
                    top: 0,
                    right: 0,
                    left: 0,
                    height: 'var(--ui-space-xl)',
                    backgroundImage:
                      'linear-gradient(to top, ' + RAMP[scheme].map((percent, i) => 'color-mix(in srgb, ' + c.ground + ' ' + percent + '%, transparent) ' + i * 6.25 + '%').join(', ') + ')',
                  }}
                />
              )}
            </div>
          </div>
        )}
      </div>
    );
  } else if (run === 'done') {
    content = (
      <div layer-name="Receipt" style={{ display: 'flex', alignItems: 'center', gap: 'var(--ui-space-sm)' }}>
        {receipt}
        <span layer-name="Receipt text" style={{ ...BODY_SM, ...FILL, color: c.muted }}>
          {receiptText}
        </span>
      </div>
    );
  }

  return (
    <div layer-name="Chat progress" style={{ display: 'flex', flexDirection: 'column', boxSizing: 'border-box', width: '100%', gap: 'var(--ui-space-sm)' }}>
      {content}
    </div>
  );
}
