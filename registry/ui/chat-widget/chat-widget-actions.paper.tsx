// ChatWidget.Actions as a Paper component: a view of chat-widget.tsx (ADR 0034),
// not distributed.
import Button from '../button/button.paper.tsx';

export default function ChatWidgetActions({
  scheme = 'light',
  children = [
    <Button key="copy" scheme={scheme} variant="secondary">
      Copy
    </Button>,
    <Button key="edit" scheme={scheme} variant="secondary">
      Edit
    </Button>,
  ],
  end,
}: {
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
  /** Secondary Buttons, at the start. */
  children?: JSX.Element[];
  /** Icon-only ghost Buttons, at the end. */
  end?: JSX.Element[];
}) {
  return (
    <div layer-name="Chat widget actions" style={{ display: 'flex', alignItems: 'center', boxSizing: 'border-box', width: '100%', gap: 'var(--ui-space-sm)' }}>
      {children}
      <div layer-name="Spacer" style={{ flexGrow: 1, flexBasis: 0 }} />
      {end}
    </div>
  );
}
