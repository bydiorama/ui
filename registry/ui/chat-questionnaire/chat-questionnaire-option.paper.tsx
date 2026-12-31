// One answer of ChatQuestionnaire's list as a Paper component: a view of
// chat-questionnaire.tsx (ADR 0034), not distributed. In code the answers are an
// array; the pictures are their own component, Questionnaire tile.
const COLOR = {
  light: {
    base: 'var(--ui-bg-base)',
    hover: 'var(--ui-bg-hover)',
    edge: 'var(--ui-border-subtle)',
    focus: 'var(--ui-border-focus)',
    primary: 'var(--ui-text-primary)',
    secondary: 'var(--ui-text-secondary)',
    muted: 'var(--ui-text-muted)',
  },
  dark: {
    base: 'var(--ui-dark-bg-base)',
    hover: 'var(--ui-dark-bg-hover)',
    edge: 'var(--ui-dark-border-subtle)',
    focus: 'var(--ui-dark-border-focus)',
    primary: 'var(--ui-dark-text-primary)',
    secondary: 'var(--ui-dark-text-secondary)',
    muted: 'var(--ui-dark-text-muted)',
  },
};

// Griddy Check.
const CHECK =
  'M8.75 18.29c-.32 0-.64-.12-.885-.365l-4.645-4.65 1.06-1.06 4.47 4.47 10.97-10.97 1.06 1.06L9.635 17.92a1.245 1.245 0 0 1-.885.365v.005Z';

export default function QuestionnaireOption({
  label = 'Launch announcement',
  isSelected = false,
  isHandoff = false,
  isMuted = false,
  state = 'rest',
  scheme = 'light',
}: {
  label?: string;
  /** In code the questionnaire's value decides it. */
  isSelected?: boolean;
  /** The answer that hands over to a person or to typing, as in something else. */
  isHandoff?: boolean;
  /** Set this on every answer that is not chosen, once one is. In code the value decides it. */
  isMuted?: boolean;
  /** Paper only. In code this comes from the pointer and keyboard. */
  state?: 'rest' | 'hover' | 'focus';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
}) {
  const c = COLOR[scheme];

  return (
    <button
      layer-name="Questionnaire option"
      style={{
        display: 'flex',
        alignItems: 'center',
        boxSizing: 'border-box',
        width: '100%',
        gap: 'var(--ui-space-sm)',
        paddingInline: 'var(--ui-space-md)',
        paddingBlock: 'var(--ui-space-sm)',
        border: '1.5px solid ' + (isSelected ? c.focus : c.edge),
        borderRadius: 'var(--ui-radius-md)',
        backgroundColor: state === 'hover' && !isSelected ? c.hover : c.base,
        ...(state === 'focus' ? { outline: '2px solid ' + c.focus, outlineOffset: '2px' } : {}),
      }}
    >
      <span
        layer-name="Label"
        style={{
          flexGrow: 1,
          flexShrink: 1,
          flexBasis: 0,
          minWidth: 0,
          fontFamily: 'var(--ui-font-body)',
          fontSize: 'var(--ui-text-body-sm)',
          fontWeight: 'var(--ui-text-body-sm-weight)' as never,
          lineHeight: 'var(--ui-text-body-sm-leading)',
          letterSpacing: 'var(--ui-text-body-sm-tracking)',
          textAlign: 'left',
          color: isSelected ? c.primary : isMuted || isHandoff ? c.muted : c.secondary,
        }}
      >
        {label}
      </span>
      {isSelected && (
        <svg layer-name="Check" width="14" height="14" viewBox="0 0 24 24" fill={c.focus} style={{ flexShrink: 0 }}>
          <path d={CHECK} />
        </svg>
      )}
    </button>
  );
}
