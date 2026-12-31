// One swatch of a ColorPicker as a Paper component: a view of color-picker.tsx
// (ADR 0034), not distributed. ColorPicker draws these from its swatches.
const COLOR = {
  light: {
    raised: 'var(--ui-bg-elevated)',
    ink: 'var(--ui-text-primary)',
    edgeStrong: 'var(--ui-border-strong)',
    gap: 'var(--ui-bg-base)',
    focus: 'var(--ui-focus-ring-color)',
  },
  dark: {
    raised: 'var(--ui-dark-bg-elevated)',
    ink: 'var(--ui-dark-text-primary)',
    edgeStrong: 'var(--ui-dark-border-strong)',
    gap: 'var(--ui-dark-bg-base)',
    focus: 'var(--ui-dark-focus-ring-color)',
  },
};

export default function ColorPickerSwatch({
  value = '#1B6C84', // data: the sample colour
  isSelected = false,
  state = 'rest',
  scheme = 'light',
}: {
  /** @control color */
  value?: string;
  isSelected?: boolean;
  /** Paper only. In code this comes from the pointer and keyboard. Focus covers the selected ring. */
  state?: 'rest' | 'hover' | 'focus';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
}) {
  const c = COLOR[scheme];
  const edge = 'inset 0 0 0 1px ' + c.edgeStrong;
  const ring = (gap: string, line: string) => ', 0 0 0 2px ' + gap + ', 0 0 0 4px ' + line;

  let shadow = edge;
  if (state === 'hover') shadow = edge + ring(c.raised, c.edgeStrong);
  if (isSelected) shadow = edge + ring(c.raised, c.ink);
  if (state === 'focus') shadow = edge + ring(c.gap, c.focus);

  return <div layer-name="Color picker swatch" style={{ flexShrink: 0, width: 24, height: 24, borderRadius: 'var(--ui-radius-sm)', backgroundColor: value, boxShadow: shadow }} />;
}
