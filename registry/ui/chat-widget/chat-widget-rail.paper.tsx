// ChatWidget.Rail as a Paper component: a view of chat-widget.tsx (ADR 0034), not
// distributed. The row scrolls in code and is cut at its end here. It reaches
// 4px past its frames on every side, as in code, where that keeps a focus ring
// from being clipped.
import Thumbnail from '../thumbnail/thumbnail.paper.tsx';

export default function ChatWidgetRail({
  scheme = 'light',
  children = [
    <Thumbnail key="1" scheme={scheme} />,
    <Thumbnail key="2" scheme={scheme} />,
    <Thumbnail key="3" scheme={scheme} />,
  ],
}: {
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
  /** Thumbnails. */
  children?: JSX.Element[];
}) {
  return (
    <div layer-name="Chat widget rail" style={{ display: 'flex', alignItems: 'center', boxSizing: 'border-box', alignSelf: 'stretch', margin: -4, padding: 4, gap: 'var(--ui-space-xs)', overflow: 'hidden' }}>
      {children}
    </div>
  );
}
