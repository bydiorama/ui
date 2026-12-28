// CardSorting.Item as a Paper component: a view of card-sorting.tsx (ADR 0034),
// not distributed. In code everything in the row is its children; here the title
// is the label, and what is under it and at the row's end are two slots.
// The shadow is --ui-shadow-md, which Paper cannot hold as a token.
// The grip is a ghost Button in code. It is drawn here because it takes a
// stronger hover on this fill, which Paper's Button does not know about.
// Not drawn: a grip the caller places elsewhere in the row.
import Badge from '../badge/badge.paper.tsx';
import Switch from '../switch/switch.paper.tsx';

const COLOR = {
  light: {
    fill: 'var(--ui-bg-elevated)',
    ink: 'var(--ui-text-primary)',
    grip: 'var(--ui-text-muted)',
    gripHover: 'var(--ui-bg-hover)',
    edge: 'var(--ui-border-focus)',
    shadowFar: 'color-mix(in srgb, var(--ui-text-primary) 14%, transparent)',
    shadowNear: 'color-mix(in srgb, var(--ui-text-primary) 8%, transparent)',
  },
  dark: {
    fill: 'var(--ui-dark-bg-elevated)',
    ink: 'var(--ui-dark-text-primary)',
    grip: 'var(--ui-dark-text-muted)',
    gripHover: 'var(--ui-dark-bg-hover)',
    edge: 'var(--ui-dark-border-focus)',
    shadowFar: 'color-mix(in srgb, var(--ui-dark-bg-base) 22.4%, transparent)',
    shadowNear: 'color-mix(in srgb, var(--ui-dark-bg-base) 12.8%, transparent)',
  },
};

// Griddy Drag Indicator.
const GRIP = 'M9 6.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Zm1.5 5.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Zm0 7a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Zm6-7a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0ZM15 20.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3ZM16.5 5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Z';

export default function CardSortingItem({
  label = 'Brand guidelines',
  state = 'rest',
  scheme = 'light',
  children = [<Badge key="badge">Team only</Badge>],
  trailing = [
    <Switch key="switch" isChecked isLabelHidden>
      Publish
    </Switch>,
  ],
}: {
  /** The row's title, and what is read out as it moves. */
  label?: string;
  /** Paper only. Hover and focus are the grip's. A lifted row waits for the arrow keys or a click; a dragged one is under the pointer. */
  state?: 'rest' | 'hover' | 'focus' | 'lifted' | 'dragging';
  /** Paper only. In code this comes from the page. Set it on what is in the row too. */
  scheme?: 'light' | 'dark';
  /** Under the title, such as a Badge. */
  children?: JSX.Element[];
  /** At the row's end, such as a Switch. */
  trailing?: JSX.Element[];
}) {
  const c = COLOR[scheme];
  const isHeld = state === 'lifted' || state === 'dragging';

  return (
    <div
      layer-name="Card sorting item"
      style={{
        display: 'flex',
        alignItems: 'center',
        flexShrink: 0,
        boxSizing: 'border-box',
        width: '100%',
        gap: 'var(--ui-space-sm)',
        paddingBlock: 'var(--ui-space-lg)',
        paddingLeft: 'var(--ui-space-xs)',
        paddingRight: 'var(--ui-space-lg)',
        borderRadius: 'var(--ui-radius-lg)',
        backgroundColor: c.fill,
        ...(isHeld ? { outline: '1px solid ' + c.edge } : {}),
        ...(state === 'dragging' ? { boxShadow: '0 1px 3px ' + c.shadowFar + ', 0 0.5px 1.5px ' + c.shadowNear } : {}),
      }}
    >
      <div
        layer-name="Grip"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          width: 'var(--ui-control-sm-height)',
          height: 'var(--ui-control-sm-height)',
          borderRadius: 'var(--ui-control-radius-sm)',
          ...(state === 'hover' ? { backgroundColor: c.gripHover } : {}),
          ...(state === 'focus' ? { outline: '2px solid ' + c.edge, outlineOffset: '2px' } : {}),
        }}
      >
        <svg layer-name="Drag indicator" width="16" height="16" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
          <path fillRule="evenodd" clipRule="evenodd" d={GRIP} style={{ fill: c.grip }} />
        </svg>
      </div>
      <div layer-name="Content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexGrow: 1, flexBasis: 0, minWidth: 0, gap: 'var(--ui-space-md)' }}>
        <div layer-name="Text" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', minWidth: 0, gap: 'var(--ui-space-xs)' }}>
          <span
            layer-name="Title"
            style={{
              maxWidth: '100%',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              fontFamily: 'var(--ui-font-body)',
              fontSize: 'var(--ui-text-body-lg)',
              fontWeight: 'var(--ui-text-body-lg-weight)' as never,
              lineHeight: 'var(--ui-text-body-lg-leading)',
              letterSpacing: 'var(--ui-text-body-lg-tracking)',
              color: c.ink,
            }}
          >
            {label}
          </span>
          {children}
        </div>
        {trailing}
      </div>
    </div>
  );
}
