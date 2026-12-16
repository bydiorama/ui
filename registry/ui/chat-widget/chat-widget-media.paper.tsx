// ChatWidget.Media as a Paper component: a view of chat-widget.tsx (ADR 0034), not
// distributed. Code takes any media as its child; here it is a picture.
// The floor behind the picture is the same in both schemes.
const RATIO = { square: '1 / 1', story: '9 / 16', portrait: '3 / 4', landscape: '4 / 3', card: '1.586 / 1', screen: '16 / 9' };

// A stand-in picture, so an instance with no props shows what it is.
const PICTURE =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><rect width="96" height="96" fill="lightsteelblue"/><circle cx="68" cy="30" r="9" fill="white"/><path d="M0 96V70l28-26 24 24 14-12 30 28v12Z" fill="slategray"/></svg>',
  );

export default function ChatWidgetMedia({
  src = PICTURE,
  ratio = 'landscape',
  overlay,
}: {
  /**
   * Empty shows the floor, as while a picture loads.
   * @control image
   */
  src?: string;
  ratio?: 'square' | 'story' | 'portrait' | 'landscape' | 'card' | 'screen';
  /** Media toggles or Badges, over the picture's bottom end corner. */
  overlay?: JSX.Element[];
}) {
  return (
    <div layer-name="Chat widget media" style={{ position: 'relative', flexShrink: 0, width: '100%', borderRadius: 'var(--ui-radius-md)' }}>
      <div
        layer-name="Frame"
        style={{ width: '100%', aspectRatio: RATIO[ratio], overflow: 'clip', borderRadius: 'var(--ui-radius-md)', backgroundColor: 'var(--ui-bg-media-floor)' }}
      >
        {src && <img layer-name="Picture" src={src} alt="" style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover' }} />}
      </div>
      {overlay && (
        <div
          layer-name="Overlay"
          style={{ position: 'absolute', right: 'var(--ui-space-sm)', bottom: 'var(--ui-space-sm)', display: 'flex', alignItems: 'center', gap: 'var(--ui-space-xs)' }}
        >
          {overlay}
        </div>
      )}
    </div>
  );
}
