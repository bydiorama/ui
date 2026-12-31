// ChatRunDock as a Paper component: a view of chat-run-dock.tsx (ADR 0034), not
// distributed. In code it keeps a margin of 24px at each side of the composer it
// sits on; here the frame around it does that.
import ChatRun from './chat-run-dock-run.paper.tsx';

const FILL = { light: 'var(--ui-bg-elevated)', dark: 'var(--ui-dark-bg-elevated)' };

export default function ChatRunDock({
  scheme = 'light',
  runs = [
    <ChatRun key="1" scheme={scheme} />,
    <ChatRun key="2" scheme={scheme} name="Images" activity="Rendering 3 of 8" elapsed="1:07" value="38" />,
  ],
}: {
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
  /** Chat runs. In code they are an array. */
  runs?: JSX.Element[];
}) {
  return (
    <div
      layer-name="Chat run dock"
      style={{
        display: 'flex',
        flexDirection: 'column',
        boxSizing: 'border-box',
        width: '100%',
        padding: 'var(--ui-space-xs)',
        borderRadius: 'var(--ui-radius-lg)',
        backgroundColor: FILL[scheme],
      }}
    >
      {runs}
    </div>
  );
}
