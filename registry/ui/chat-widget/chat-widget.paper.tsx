// ChatWidget as a Paper component: a view of chat-widget.tsx (ADR 0034), not
// distributed. It is the card; its parts are the Chat widget components beside it.
import ChatWidgetActions from './chat-widget-actions.paper.tsx';
import ChatWidgetBody from './chat-widget-body.paper.tsx';
import ChatWidgetHeader from './chat-widget-header.paper.tsx';

const FILL = { light: 'var(--ui-bg-elevated)', dark: 'var(--ui-dark-bg-elevated)' };

export default function ChatWidget({
  scheme = 'light',
  children = [
    <ChatWidgetHeader key="header" scheme={scheme} />,
    <ChatWidgetBody key="body" scheme={scheme} />,
    <ChatWidgetActions key="actions" scheme={scheme} />,
  ],
}: {
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
  /** A header and a body, or a picture and its caption, then the actions. */
  children?: JSX.Element[];
}) {
  return (
    <div
      layer-name="Chat widget"
      style={{
        display: 'flex',
        flexDirection: 'column',
        boxSizing: 'border-box',
        width: '100%',
        gap: 'var(--ui-space-sm)',
        padding: 'var(--ui-space-sm)',
        borderRadius: 'var(--ui-radius-lg)',
        backgroundColor: FILL[scheme],
      }}
    >
      {children}
    </div>
  );
}
