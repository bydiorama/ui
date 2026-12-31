// One step of ChatProgress as a Paper component: a view of chat-progress.tsx (ADR
// 0034), not distributed. In code the steps are an array, and the rail that joins
// them comes from their order; here each step says whether it is the last.
import Button from '../button/button.paper.tsx';
import StatusMatrix from '../status-matrix/status-matrix.paper.tsx';

const COLOR = {
  light: {
    rail: 'var(--ui-border-default)',
    secondary: 'var(--ui-text-secondary)',
    muted: 'var(--ui-text-muted)',
    success: 'var(--ui-intent-success-fg)',
    danger: 'var(--ui-intent-danger-fg)',
  },
  dark: {
    rail: 'var(--ui-dark-border-default)',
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
const CAPTION = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-caption)',
  fontWeight: 'var(--ui-text-caption-weight)' as never,
  lineHeight: 'var(--ui-text-caption-leading)',
  letterSpacing: 'var(--ui-text-caption-tracking)',
};
const LABEL_SM = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-label-sm)',
  fontWeight: 'var(--ui-text-label-sm-weight)' as never,
  lineHeight: 'var(--ui-text-label-sm-leading)',
  letterSpacing: 'var(--ui-text-label-sm-tracking)',
};
const MEDIUM = { fontWeight: 'var(--ui-weight-medium)' as never };

// Griddy CheckCircle.
const DONE =
  'M2 12c0 5.515 4.485 10 10 10s10-4.485 10-10S17.515 2 12 2 2 6.485 2 12Zm1.5 0c0-4.685 3.815-8.5 8.5-8.5 4.685 0 8.5 3.815 8.5 8.5 0 4.685-3.815 8.5-8.5 8.5-4.685 0-8.5-3.815-8.5-8.5Zm6.115 3.175c.245.245.565.365.885.365.32 0 .64-.12.885-.365L17.28 9.28l-1.06-1.06-5.72 5.72-2.22-2.22-1.06 1.06 2.395 2.395Z';
// Griddy CloseCircle.
const FAILED =
  'M2 12C2 6.485 6.485 2 12 2s10 4.485 10 10-4.485 10-10 10S2 17.515 2 12Zm1.5 0c0 4.685 3.815 8.5 8.5 8.5 4.685 0 8.5-3.815 8.5-8.5 0-4.685-3.815-8.5-8.5-8.5-4.685 0-8.5 3.815-8.5 8.5Zm8.5-1.06 3.22-3.22 1.06 1.06L13.06 12l3.22 3.22-1.06 1.06L12 13.06l-3.22 3.22-1.06-1.06L10.94 12 7.72 8.78l1.06-1.06L12 10.94Z';

export default function ProgressStep({
  label = 'Read the launch notes',
  status = 'done',
  duration = '2.1s',
  detail = '',
  retryLabel = '',
  isLast = false,
  scheme = 'light',
  icon,
  chips,
  steps,
}: {
  label?: string;
  status?: 'done' | 'current' | 'pending' | 'failed';
  /** Its place stays when it is empty. */
  duration?: string;
  /** A small line under the label. Empty hides it; in code, leave it out. */
  detail?: string;
  /** Failed only, in place of the duration. Empty hides the button; in code, leave it out. */
  retryLabel?: string;
  /** Ends the rail. In code it comes from the order. */
  isLast?: boolean;
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
  /** 14px, in place of the check on a step that is done. */
  icon?: JSX.Element;
  /** Progress chips, under the label. */
  chips?: JSX.Element[];
  /** Progress branches. */
  steps?: JSX.Element[];
}) {
  const c = COLOR[scheme];
  const hasBranches = (steps ?? []).length > 0;
  const hasRail = !isLast || hasBranches;
  const ink = status === 'current' ? c.secondary : status === 'failed' ? c.danger : c.muted;

  return (
    <div layer-name="Progress step" style={{ display: 'flex', flexDirection: 'column', boxSizing: 'border-box', width: '100%' }}>
      <div layer-name="Row" style={{ display: 'flex', gap: 'var(--ui-space-sm)' }}>
        <div
          layer-name="Node"
          style={{ display: 'flex', flexDirection: 'column', flexShrink: 0, boxSizing: 'border-box', width: 16, gap: 'var(--ui-space-xs)', paddingBottom: hasRail && !hasBranches ? 'var(--ui-space-xs)' : 0 }}
        >
          <div layer-name="Seat" style={{ display: 'flex', flexShrink: 0, alignItems: 'center', justifyContent: 'center', width: 16, height: 16 }}>
            {status === 'current' && <StatusMatrix scheme={scheme} size="sm" />}
            {status === 'pending' && (
              <div layer-name="Ring" style={{ flexShrink: 0, boxSizing: 'border-box', width: 14, height: 14, border: '1.5px solid ' + c.rail, borderRadius: 'var(--ui-radius-full)' }} />
            )}
            {status === 'done' && icon}
            {((status === 'done' && !icon) || status === 'failed') && (
              <svg layer-name="Glyph" width="14" height="14" viewBox="0 0 24 24" fill={status === 'done' ? c.success : c.danger} style={{ flexShrink: 0 }}>
                <path d={status === 'done' ? DONE : FAILED} fillRule="evenodd" />
              </svg>
            )}
          </div>
          {hasRail && <div layer-name="Rail" style={{ flexGrow: 1, flexBasis: 0, width: 1, minHeight: 4, marginLeft: 8, backgroundColor: c.rail }} />}
        </div>
        <div
          layer-name="Content"
          style={{
            display: 'flex',
            flexDirection: 'column',
            flexGrow: 1,
            flexShrink: 1,
            flexBasis: 0,
            minWidth: 0,
            paddingBottom: !hasRail ? 0 : hasBranches ? 'var(--ui-space-sm)' : 'var(--ui-space-md)',
          }}
        >
          <div layer-name="Line" style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--ui-space-sm)' }}>
            <span
              layer-name="Label"
              style={{ ...BODY_SM, ...(status === 'current' || status === 'failed' ? MEDIUM : {}), flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, color: ink }}
            >
              {label}
            </span>
            {status === 'failed' && retryLabel !== '' ? (
              <div layer-name="Retry" style={{ display: 'flex', flexShrink: 0, alignItems: 'center', height: 16 }}>
                <Button variant="ghost" size="sm" scheme={scheme}>
                  {retryLabel}
                </Button>
              </div>
            ) : (
              <span layer-name="Duration" style={{ ...CAPTION, flexShrink: 0, minWidth: 40, textAlign: 'right', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums', color: c.muted }}>
                {duration}
              </span>
            )}
            <div layer-name="Chevron place" style={{ flexShrink: 0, width: 16, height: 16 }} />
          </div>
          {chips && (
            <div layer-name="Chips" style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--ui-space-xs)', marginTop: 6 }}>
              {chips}
            </div>
          )}
          {detail !== '' && (
            <span layer-name="Detail" style={{ ...LABEL_SM, paddingTop: 'var(--ui-space-xs)', paddingRight: 64, color: c.muted }}>
              {detail}
            </span>
          )}
        </div>
      </div>
      {hasBranches && (
        <div layer-name="Branches" style={{ display: 'flex', flexDirection: 'column' }}>
          {steps}
        </div>
      )}
    </div>
  );
}
