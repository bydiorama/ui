// One Accordion.Item with its trigger and panel, as a Paper component: a view of
// accordion.tsx (ADR 0034), not distributed.
const COLOR = {
  light: {
    tile: 'var(--ui-bg-elevated)',
    hover: 'var(--ui-bg-hover)',
    title: 'var(--ui-text-primary)',
    disabled: 'var(--ui-text-disabled)',
    chevron: 'var(--ui-text-muted)',
    focus: 'var(--ui-border-focus)',
    body: 'var(--ui-text-secondary)',
  },
  dark: {
    tile: 'var(--ui-dark-bg-elevated)',
    hover: 'var(--ui-dark-bg-hover)',
    title: 'var(--ui-dark-text-primary)',
    disabled: 'var(--ui-dark-text-disabled)',
    chevron: 'var(--ui-dark-text-muted)',
    focus: 'var(--ui-dark-border-focus)',
    body: 'var(--ui-dark-text-secondary)',
  },
};

const BODY_SM = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-body-sm)',
  fontWeight: 'var(--ui-text-body-sm-weight)' as never,
  lineHeight: 'var(--ui-text-body-sm-leading)',
  letterSpacing: 'var(--ui-text-body-sm-tracking)',
};

// Griddy ChevronDown.
const CHEVRON =
  'M12 16.54c-.32 0-.64-.12-.885-.365L3.97 9.03l1.06-1.06L12 14.94l6.97-6.97 1.06 1.06-7.145 7.145a1.245 1.245 0 0 1-.885.365Z';

export default function AccordionItem({
  title = 'What does your process look like?',
  variant = 'plain',
  isOpen = false,
  isDisabled = false,
  state = 'rest',
  scheme = 'light',
  icon,
  children = [
    <p key="text" layer-name="Panel text" style={{ ...BODY_SM, margin: 0, color: COLOR[scheme].body }}>
      We start with your goals, then design and build in short rounds.
    </p>,
  ],
}: {
  title?: string;
  /** The accordion's variant. Give every item the same one. */
  variant?: 'plain' | 'card';
  /** In code the accordion holds which items are open. */
  isOpen?: boolean;
  isDisabled?: boolean;
  /** Paper only. In code this comes from the pointer and keyboard. */
  state?: 'rest' | 'hover' | 'focus';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
  /** 16px, in the title's ink. */
  icon?: JSX.Element;
  /** What the open item shows. */
  children?: JSX.Element[];
}) {
  const c = COLOR[scheme];
  const isCard = variant === 'card';
  const isLit = state === 'hover' && !isDisabled;

  return (
    <div
      layer-name="Accordion item"
      style={{
        display: 'flex',
        flexDirection: 'column',
        boxSizing: 'border-box',
        width: '100%',
        paddingBlock: isCard ? 'var(--ui-space-sm)' : 0,
        borderRadius: isCard ? 'var(--ui-radius-md)' : 0,
        backgroundColor: isCard ? (isLit ? c.hover : c.tile) : 'transparent',
      }}
    >
      <div layer-name="Header" style={{ display: 'flex', alignItems: 'center', boxSizing: 'border-box', width: '100%', paddingInline: 'var(--ui-space-sm)' }}>
        <div
          layer-name="Trigger"
          style={{
            display: 'flex',
            flexGrow: 1,
            flexShrink: 1,
            flexBasis: 0,
            alignItems: 'center',
            boxSizing: 'border-box',
            minWidth: 0,
            gap: 'var(--ui-space-sm)',
            padding: 'var(--ui-space-md)',
            borderRadius: 'var(--ui-radius-sm)',
            backgroundColor: !isCard && isLit ? c.hover : 'transparent',
            ...(state === 'focus' ? { outline: '2px solid ' + c.focus, outlineOffset: '2px' } : {}),
          }}
        >
          {icon}
          <span
            layer-name="Title"
            style={{ ...BODY_SM, flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: 1, overflow: 'hidden', color: isDisabled ? c.disabled : c.title }}
          >
            {title}
          </span>
          <svg layer-name="Chevron" width="16" height="16" viewBox="0 0 24 24" fill={c.chevron} style={{ flexShrink: 0 }}>
            <path d={CHEVRON} transform={isOpen ? 'rotate(180 12 12)' : 'rotate(0 12 12)'} />
          </svg>
        </div>
      </div>
      {isOpen && (
        <div layer-name="Panel" style={{ boxSizing: 'border-box', width: '100%', paddingInline: 'var(--ui-space-sm)' }}>
          <div layer-name="Panel content" style={{ display: 'flex', flexDirection: 'column', boxSizing: 'border-box', gap: 'var(--ui-space-lg)', padding: 'var(--ui-space-md)' }}>
            {children}
          </div>
        </div>
      )}
    </div>
  );
}
