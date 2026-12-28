// Menu.Group as a Paper component: a view of menu.tsx (ADR 0034), not distributed.
import MenuItem from './menu-item.paper.tsx';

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

export default function MenuGroup({
  label = 'View',
  scheme = 'light',
  children = [<MenuItem key="first">List</MenuItem>, <MenuItem key="second">Board</MenuItem>],
}: {
  label?: string;
  /** Paper only. In code this comes from the page. Set it on each item too. */
  scheme?: 'light' | 'dark';
  children?: JSX.Element[];
}) {
  return (
    <div layer-name="Menu group" style={{ display: 'flex', flexDirection: 'column', width: '100%' }}>
      {label && (
        <div
          layer-name="Label row"
          style={{ display: 'flex', paddingInline: 'var(--ui-row-inset)', paddingTop: 'var(--ui-row-block-inset)', paddingBottom: 'var(--ui-space-sm)' }}
        >
          <span layer-name="Label" style={{ ...LABEL_SM, color: COLOR[scheme].label }}>
            {label}
          </span>
        </div>
      )}
      {children}
    </div>
  );
}
