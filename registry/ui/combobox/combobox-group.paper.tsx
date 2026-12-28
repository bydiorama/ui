// A labelled group of Combobox options as a Paper component: a view of
// combobox.tsx (ADR 0034), not distributed.
import ComboboxOption from './combobox-option.paper.tsx';

const COLOR = {
  light: {
    label: 'var(--ui-text-muted)',
  },
  dark: {
    label: 'var(--ui-dark-text-muted)',
  },
};

const LABEL_SM = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-label-sm)',
  fontWeight: 'var(--ui-text-label-sm-weight)' as never,
  lineHeight: 'var(--ui-text-label-sm-leading)',
  letterSpacing: 'var(--ui-text-label-sm-tracking)',
};

export default function ComboboxGroup({
  label = 'Designers',
  scheme = 'light',
  children = [<ComboboxOption key="first">Josef Müller-Brockmann</ComboboxOption>, <ComboboxOption key="second">Johannes Gutenberg</ComboboxOption>],
}: {
  label?: string;
  /** Paper only. In code this comes from the page. Set it on each option too. */
  scheme?: 'light' | 'dark';
  children?: JSX.Element[];
}) {
  return (
    <div layer-name="Combobox group" style={{ display: 'flex', flexDirection: 'column', flexShrink: 0, width: '100%' }}>
      <div
        layer-name="Label row"
        style={{ display: 'flex', paddingInline: 'var(--ui-row-inset)', paddingTop: 'var(--ui-row-block-inset)', paddingBottom: 'var(--ui-space-sm)' }}
      >
        <span layer-name="Label" style={{ ...LABEL_SM, color: COLOR[scheme].label }}>
          {label}
        </span>
      </div>
      {children}
    </div>
  );
}
