// Menu.SubTrigger as a Paper component: a view of menu.tsx (ADR 0034), not distributed.
import MenuItem from './menu-item.paper.tsx';

const COLOR = {
  light: {
    ink: 'var(--ui-text-primary)',
    disabled: 'var(--ui-text-disabled)',
  },
  dark: {
    ink: 'var(--ui-dark-text-primary)',
    disabled: 'var(--ui-dark-text-disabled)',
  },
};

export default function MenuSubTrigger({
  children = 'Move to',
  isDisabled = false,
  state = 'rest',
  scheme = 'light',
  icon,
}: {
  /** @label Label */
  children?: string;
  isDisabled?: boolean;
  /** Paper only. Highlighted, by the pointer or the arrow keys. */
  state?: 'rest' | 'hover';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
  /** 16px, in the row's ink. */
  icon?: JSX.Element;
}) {
  const c = COLOR[scheme];

  return (
    <MenuItem
      isDisabled={isDisabled}
      state={state}
      scheme={scheme}
      icon={icon!}
      trailing={
        <svg layer-name="Chevron right" width="16" height="16" viewBox="0 0 24 24" fill={isDisabled ? c.disabled : c.ink} style={{ flexShrink: 0 }}>
          <path d="m9.03 20.03-1.06-1.06L14.94 12 7.97 5.03l1.06-1.06 7.145 7.145c.485.485.485 1.28 0 1.77L9.03 20.03Z" />
        </svg>
      }
    >
      {children}
    </MenuItem>
  );
}
