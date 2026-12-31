// One agent's lane of a parallel ChatProgress as a Paper component: a view of
// chat-progress.tsx (ADR 0034), not distributed. In code the lanes are an array,
// and the rail that joins them comes from their order.
import Button from '../button/button.paper.tsx';
import StatusMatrix from '../status-matrix/status-matrix.paper.tsx';

const COLOR = {
  light: {
    fill: 'var(--ui-bg-elevated)',
    rail: 'var(--ui-border-default)',
    focus: 'var(--ui-border-focus)',
    secondary: 'var(--ui-text-secondary)',
    muted: 'var(--ui-text-muted)',
    success: 'var(--ui-intent-success-fg)',
    danger: 'var(--ui-intent-danger-fg)',
  },
  dark: {
    fill: 'var(--ui-dark-bg-elevated)',
    rail: 'var(--ui-dark-border-default)',
    focus: 'var(--ui-dark-border-focus)',
    secondary: 'var(--ui-dark-text-secondary)',
    muted: 'var(--ui-dark-text-muted)',
    success: 'var(--ui-dark-intent-success-fg)',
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

// Griddy CheckCircle.
const DONE =
  'M2 12c0 5.515 4.485 10 10 10s10-4.485 10-10S17.515 2 12 2 2 6.485 2 12Zm1.5 0c0-4.685 3.815-8.5 8.5-8.5 4.685 0 8.5 3.815 8.5 8.5 0 4.685-3.815 8.5-8.5 8.5-4.685 0-8.5-3.815-8.5-8.5Zm6.115 3.175c.245.245.565.365.885.365.32 0 .64-.12.885-.365L17.28 9.28l-1.06-1.06-5.72 5.72-2.22-2.22-1.06 1.06 2.395 2.395Z';
// Griddy CloseCircle.
const FAILED =
  'M2 12C2 6.485 6.485 2 12 2s10 4.485 10 10-4.485 10-10 10S2 17.515 2 12Zm1.5 0c0 4.685 3.815 8.5 8.5 8.5 4.685 0 8.5-3.815 8.5-8.5 0-4.685-3.815-8.5-8.5-8.5-4.685 0-8.5 3.815-8.5 8.5Zm8.5-1.06 3.22-3.22 1.06 1.06L13.06 12l3.22 3.22-1.06 1.06L12 13.06l-3.22 3.22-1.06-1.06L10.94 12 7.72 8.78l1.06-1.06L12 10.94Z';
// Griddy ChevronDown.
const CHEVRON =
  'M12 16.54c-.32 0-.64-.12-.885-.365L3.97 9.03l1.06-1.06L12 14.94l6.97-6.97 1.06 1.06-7.145 7.145a1.245 1.245 0 0 1-.885.365Z';

export default function ProgressLane({
  name = 'Research',
  activity = 'Reading 12 sources',
  status = 'current',
  duration = '0:42',
  retryLabel = '',
  hasSteps = true,
  isOpen = false,
  isLast = false,
  state = 'rest',
  scheme = 'light',
  steps,
}: {
  name?: string;
  activity?: string;
  status?: 'done' | 'current' | 'pending' | 'failed';
  /** Its place stays when it is empty, except on a pending lane. */
  duration?: string;
  /** Failed only. Empty hides the button; in code, leave it out. */
  retryLabel?: string;
  /** Adds the chevron that opens the lane. Not on a failed one. In code it comes from the steps. */
  hasSteps?: boolean;
  /** Shows the steps. */
  isOpen?: boolean;
  /** Ends the rail. In code it comes from the order. */
  isLast?: boolean;
  /** Paper only. In code this comes from the keyboard. */
  state?: 'rest' | 'focus';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
  /** Progress steps, shown when it is open. */
  steps?: JSX.Element[];
}) {
  const c = COLOR[scheme];
  const canOpen = hasSteps && status !== 'failed';
  const isShown = canOpen && isOpen;
  const hasEnd = canOpen || (status !== 'failed' && (status !== 'pending' || duration !== ''));
  const ring = canOpen && state === 'focus' ? { outline: '2px solid ' + c.focus, outlineOffset: '2px' } : {};

  const glyph =
    status === 'current' ? (
      <StatusMatrix scheme={scheme} size="sm" />
    ) : status === 'pending' ? (
      <div layer-name="Ring" style={{ flexShrink: 0, boxSizing: 'border-box', width: 14, height: 14, border: '1.5px solid ' + c.rail, borderRadius: 'var(--ui-radius-full)' }} />
    ) : (
      <svg layer-name="Glyph" width="14" height="14" viewBox="0 0 24 24" fill={status === 'done' ? c.success : c.danger} style={{ flexShrink: 0 }}>
        <path d={status === 'done' ? DONE : FAILED} fillRule="evenodd" />
      </svg>
    );
  const line = (
    <>
      <span layer-name="Name" style={{ ...LABEL_MD, flexShrink: 0, width: isShown ? 102 : 104, color: status === 'pending' ? c.muted : c.secondary }}>
        {name}
      </span>
      <span
        layer-name="Activity"
        style={{
          ...BODY_SM,
          ...(status === 'failed' ? { fontWeight: 'var(--ui-weight-medium)' as never } : {}),
          flexGrow: 1,
          flexShrink: 1,
          flexBasis: 0,
          minWidth: 0,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
          color: status === 'failed' ? c.danger : c.muted,
        }}
      >
        {activity}
      </span>
      {hasEnd && (
        <span layer-name="Duration" style={{ ...CAPTION, flexShrink: 0, minWidth: 40, textAlign: 'right', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums', color: c.muted }}>
          {duration}
        </span>
      )}
      {hasEnd && (
        <div layer-name="Chevron place" style={{ display: 'flex', flexShrink: 0, alignItems: 'center', justifyContent: 'center', width: 16, height: 16 }}>
          {canOpen && (
            <svg layer-name="Chevron" width="12" height="12" viewBox="0 0 24 24" fill={c.muted}>
              <path d={CHEVRON} transform={isOpen ? 'rotate(180 12 12)' : 'rotate(0 12 12)'} />
            </svg>
          )}
        </div>
      )}
      {status === 'failed' && retryLabel !== '' && (
        <div layer-name="Retry" style={{ display: 'flex', flexShrink: 0, alignItems: 'center', height: 16 }}>
          <Button variant="ghost" size="sm" scheme={scheme}>
            {retryLabel}
          </Button>
        </div>
      )}
    </>
  );

  return (
    <div layer-name="Progress lane" style={{ display: 'flex', boxSizing: 'border-box', width: '100%' }}>
      <div layer-name="Rail place" style={{ display: 'flex', flexDirection: 'column', flexShrink: 0, boxSizing: 'border-box', width: 9, paddingLeft: 8 }}>
        <div layer-name="Rail" style={{ width: 1, backgroundColor: c.rail, ...(isLast ? { height: 17 } : { flexGrow: 1, flexBasis: 0 }) }} />
      </div>
      <div layer-name="Stub" style={{ flexShrink: 0, width: 11, height: 1, marginTop: 16, backgroundColor: c.rail }} />
      <div
        layer-name="Content"
        style={{ display: 'flex', flexDirection: 'column', flexGrow: 1, flexShrink: 1, flexBasis: 0, boxSizing: 'border-box', minWidth: 0, paddingLeft: 'var(--ui-space-xs)', paddingBottom: isLast ? 0 : 'var(--ui-space-xs)' }}
      >
        {isShown ? (
          <div
            layer-name="Open lane"
            style={{ display: 'flex', flexDirection: 'column', paddingInline: 'var(--ui-space-md)', paddingBlock: 'var(--ui-space-sm)', borderRadius: 'var(--ui-radius-md)', backgroundColor: c.fill }}
          >
            <div layer-name="Root" style={{ display: 'flex', gap: 'var(--ui-space-sm)' }}>
              <div layer-name="Node" style={{ display: 'flex', flexDirection: 'column', flexShrink: 0, boxSizing: 'border-box', width: 16, gap: 'var(--ui-space-xs)', paddingBottom: 'var(--ui-space-xs)' }}>
                <div layer-name="Seat" style={{ display: 'flex', flexShrink: 0, alignItems: 'center', justifyContent: 'center', width: 16, height: 16 }}>
                  {glyph}
                </div>
                <div layer-name="Rail" style={{ flexGrow: 1, flexBasis: 0, width: 1, minHeight: 4, marginLeft: 8, backgroundColor: c.rail }} />
              </div>
              <div layer-name="Line place" style={{ flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, paddingBottom: 'var(--ui-space-md)' }}>
                <div layer-name="Line" style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--ui-space-sm)', borderRadius: 'var(--ui-radius-sm)', ...ring }}>
                  {line}
                </div>
              </div>
            </div>
            {steps}
          </div>
        ) : (
          <div
            layer-name="Line"
            style={{
              display: 'flex',
              alignItems: 'center',
              boxSizing: 'border-box',
              minHeight: 32,
              gap: 'var(--ui-space-sm)',
              paddingBlock: 'var(--ui-space-sm)',
              paddingLeft: 'var(--ui-space-md)',
              paddingRight: status === 'failed' ? 'var(--ui-space-xs)' : 'var(--ui-space-md)',
              borderRadius: 'var(--ui-radius-md)',
              backgroundColor: c.fill,
              ...ring,
            }}
          >
            {glyph}
            {line}
          </div>
        )}
      </div>
    </div>
  );
}
