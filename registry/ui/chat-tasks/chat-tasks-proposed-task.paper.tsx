// One task in a proposed ChatTasks as a Paper component: a view of chat-tasks.tsx
// (ADR 0034), not distributed. In code the tasks are an array, and their places
// give the numbers.
import Button from '../button/button.paper.tsx';

const COLOR = {
  light: {
    hover: 'var(--ui-bg-hover)',
    secondary: 'var(--ui-text-secondary)',
    muted: 'var(--ui-text-muted)',
  },
  dark: {
    hover: 'var(--ui-dark-bg-hover)',
    secondary: 'var(--ui-dark-text-secondary)',
    muted: 'var(--ui-dark-text-muted)',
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

// Griddy Close.
const CLOSE =
  'm20.28 4.78-1.06-1.06L12 10.94 4.78 3.72 3.72 4.78 10.94 12l-7.22 7.22 1.06 1.06L12 13.06l7.22 7.22 1.06-1.06L13.06 12l7.22-7.22Z';

export default function ProposedTask({
  number = 1,
  label = 'Read the launch notes',
  isDroppable = true,
  state = 'rest',
  scheme = 'light',
}: {
  /** In code it comes from the task's place. */
  number?: number;
  label?: string;
  /** Hovering shows a button that drops it. In code the plan has it when onDropAction is set. */
  isDroppable?: boolean;
  /** Paper only. In code this comes from the pointer. */
  state?: 'rest' | 'hover';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
}) {
  const c = COLOR[scheme];

  return (
    <div
      layer-name="Proposed task"
      style={{
        display: 'flex',
        alignItems: 'center',
        boxSizing: 'border-box',
        width: '100%',
        minHeight: 32,
        gap: 'var(--ui-space-sm)',
        paddingBlock: 'var(--ui-space-xs)',
        paddingLeft: 'var(--ui-space-md)',
        paddingRight: isDroppable ? 'var(--ui-space-xs)' : 'var(--ui-space-md)',
        borderRadius: isDroppable ? 'var(--ui-radius-md)' : 0,
        backgroundColor: isDroppable && state === 'hover' ? c.hover : 'transparent',
      }}
    >
      <span layer-name="Number" style={{ ...CAPTION, flexShrink: 0, width: 16, textAlign: 'right', fontVariantNumeric: 'tabular-nums', color: c.muted }}>
        {number}
      </span>
      <span layer-name="Label" style={{ ...BODY_SM, flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, color: c.secondary }}>
        {label}
      </span>
      {isDroppable && (
        <div layer-name="Drop" style={{ display: 'flex', flexShrink: 0, opacity: state === 'hover' ? 1 : 0 }}>
          <Button
            variant="ghost"
            size="sm"
            isIconOnly
            scheme={scheme}
            icon={
              <svg layer-name="Cross" width="16" height="16" viewBox="0 0 24 24" fill={c.secondary}>
                <path d={CLOSE} />
              </svg>
            }
          />
        </div>
      )}
    </div>
  );
}
