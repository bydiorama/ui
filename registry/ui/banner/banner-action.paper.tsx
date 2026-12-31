// Banner.Action as a Paper component: a view of banner.tsx (ADR 0034), not distributed.
import Button from '../button/button.paper.tsx';

const COLOR = {
  light: {
    neutral: { ink: 'var(--ui-text-muted)', hover: 'color-mix(in srgb, var(--ui-text-muted) 10%, transparent)', pressed: 'color-mix(in srgb, var(--ui-text-muted) 15%, transparent)' },
    success: { ink: 'var(--ui-intent-success-fg)', hover: 'color-mix(in srgb, var(--ui-intent-success-fg) 10%, transparent)', pressed: 'color-mix(in srgb, var(--ui-intent-success-fg) 15%, transparent)' },
    warning: { ink: 'var(--ui-intent-warning-fg)', hover: 'color-mix(in srgb, var(--ui-intent-warning-fg) 10%, transparent)', pressed: 'color-mix(in srgb, var(--ui-intent-warning-fg) 15%, transparent)' },
    danger: { ink: 'var(--ui-text-on-danger-subtle)', hover: 'color-mix(in srgb, var(--ui-text-on-danger-subtle) 10%, transparent)', pressed: 'color-mix(in srgb, var(--ui-text-on-danger-subtle) 15%, transparent)' },
    focus: 'var(--ui-border-focus)',
  },
  dark: {
    neutral: { ink: 'var(--ui-dark-text-muted)', hover: 'color-mix(in srgb, var(--ui-dark-text-muted) 10%, transparent)', pressed: 'color-mix(in srgb, var(--ui-dark-text-muted) 15%, transparent)' },
    success: { ink: 'var(--ui-dark-intent-success-fg)', hover: 'color-mix(in srgb, var(--ui-dark-intent-success-fg) 10%, transparent)', pressed: 'color-mix(in srgb, var(--ui-dark-intent-success-fg) 15%, transparent)' },
    warning: { ink: 'var(--ui-dark-intent-warning-fg)', hover: 'color-mix(in srgb, var(--ui-dark-intent-warning-fg) 10%, transparent)', pressed: 'color-mix(in srgb, var(--ui-dark-intent-warning-fg) 15%, transparent)' },
    danger: { ink: 'var(--ui-dark-text-on-danger-subtle)', hover: 'color-mix(in srgb, var(--ui-dark-text-on-danger-subtle) 10%, transparent)', pressed: 'color-mix(in srgb, var(--ui-dark-text-on-danger-subtle) 15%, transparent)' },
    focus: 'var(--ui-dark-border-focus)',
  },
};

export default function BannerAction({
  children = 'Review',
  intent = 'neutral',
  state = 'rest',
  scheme = 'light',
}: {
  /** @label Label */
  children?: string;
  /** The banner's intent. In code it comes from the banner. */
  intent?: 'neutral' | 'info' | 'success' | 'warning' | 'danger';
  /** Paper only. In code this comes from the pointer and keyboard. */
  state?: 'rest' | 'hover' | 'pressed' | 'focus';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
}) {
  if (intent === 'info') {
    return (
      <Button state={state} scheme={scheme}>
        {children}
      </Button>
    );
  }
  const look = COLOR[scheme][intent];

  return (
    <button
      layer-name="Banner action"
      style={{
        display: 'flex',
        flexShrink: 0,
        alignItems: 'center',
        justifyContent: 'center',
        boxSizing: 'border-box',
        width: 'fit-content',
        height: 'var(--ui-control-md-height)',
        paddingInline: 'var(--ui-control-md-inset)',
        paddingBlock: 'var(--ui-space-sm)',
        border: 'none',
        borderRadius: 'var(--ui-control-radius-md)',
        backgroundColor: state === 'hover' ? look.hover : state === 'pressed' ? look.pressed : 'transparent',
        boxShadow: 'inset 0 0 0 1.5px ' + look.ink,
        ...(state === 'focus' ? { outline: '2px solid ' + COLOR[scheme].focus, outlineOffset: '2px' } : {}),
      }}
    >
      <span
        layer-name="Label"
        style={{
          fontFamily: 'var(--ui-font-body)',
          fontSize: 'var(--ui-text-button-sm)',
          fontWeight: 'var(--ui-weight-bold)' as never,
          lineHeight: 'var(--ui-leading-flat)',
          letterSpacing: 'var(--ui-tracking-tight)',
          whiteSpace: 'nowrap',
          color: look.ink,
        }}
      >
        {children}
      </span>
    </button>
  );
}
