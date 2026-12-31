// Radio.Group as a Paper component: a view of radio.tsx (ADR 0034), not distributed.
// Disabled and invalid reach the options through context in code; in Paper they
// are on each option.
import Radio from './radio.paper.tsx';

const COLOR = {
  light: { primary: 'var(--ui-text-primary)', muted: 'var(--ui-text-muted)', danger: 'var(--ui-intent-danger-fg)' },
  dark: { primary: 'var(--ui-dark-text-primary)', muted: 'var(--ui-dark-text-muted)', danger: 'var(--ui-dark-intent-danger-fg)' },
};

const CAPTION = {
  paddingTop: 'var(--ui-space-md)',
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-caption)',
  fontWeight: 'var(--ui-text-caption-weight)' as never,
  lineHeight: 'var(--ui-text-caption-leading)',
  letterSpacing: 'var(--ui-text-caption-tracking)',
};

export default function RadioGroup({
  label = 'Who can open this file?',
  isLabelHidden = false,
  orientation = 'vertical',
  hasDescriptions = false,
  errorText = '',
  helperText = '',
  scheme = 'light',
  children = [
    <Radio key="everyone" isSelected>
      Everyone in the workspace
    </Radio>,
    <Radio key="team">Only my team</Radio>,
    <Radio key="me">Only me</Radio>,
  ],
}: {
  label?: string;
  isLabelHidden?: boolean;
  orientation?: 'vertical' | 'horizontal';
  /** Set it when an option has a description: the options then stand 12px apart, not 8. Code sees that for itself. */
  hasDescriptions?: boolean;
  /** Empty hides it. Set Is invalid on each option too; code does that for you. */
  errorText?: string;
  /** Empty hides it. */
  helperText?: string;
  /** Paper only. In code this comes from the page. Set it on each option too. */
  scheme?: 'light' | 'dark';
  children?: JSX.Element[];
}) {
  const c = COLOR[scheme];
  const isRow = orientation === 'horizontal';

  return (
    <div layer-name="Radio group" style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
      {!isLabelHidden && (
        <span
          layer-name="Label"
          style={{
            fontFamily: 'var(--ui-font-body)',
            fontSize: 'var(--ui-text-label-md)',
            fontWeight: 'var(--ui-text-label-md-weight)' as never,
            lineHeight: 'var(--ui-text-label-md-leading)',
            letterSpacing: 'var(--ui-text-label-md-tracking)',
            color: c.primary,
          }}
        >
          {label}
        </span>
      )}
      <div
        layer-name="Options"
        style={{
          display: 'flex',
          flexDirection: isRow ? 'row' : 'column',
          flexWrap: isRow ? 'wrap' : 'nowrap',
          alignItems: isRow ? 'center' : 'stretch',
          minWidth: 0,
          gap: isRow ? 'var(--ui-space-xl)' : hasDescriptions ? 'var(--ui-space-md)' : 'var(--ui-space-sm)',
          paddingTop: isLabelHidden ? 0 : 'var(--ui-space-md)',
        }}
      >
        {children}
      </div>
      {errorText !== '' && (
        <span layer-name="Error" style={{ ...CAPTION, color: c.danger }}>
          {errorText}
        </span>
      )}
      {helperText !== '' && (
        <span layer-name="Helper" style={{ ...CAPTION, color: c.muted }}>
          {helperText}
        </span>
      )}
    </div>
  );
}
