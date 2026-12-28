// ImageOverlay as a Paper component: a view of image-overlay.tsx (ADR 0034), not
// distributed. It takes the width of the frame it is in and its height from Ratio.
// In code the title and description are parts among the children; here they are
// text, under whatever else is on the picture. Src takes a URL of an image in Paper.
const WELL = { light: 'var(--ui-bg-sunken)', dark: 'var(--ui-dark-bg-sunken)' };

// The veil and its inks are the same in both schemes, as the photograph is.
const VEIL = 'color-mix(in srgb, var(--ui-bg-media) 72%, transparent)';
const CLEAR = 'color-mix(in srgb, var(--ui-bg-media) 0%, transparent)';

const RATIO = { square: '1 / 1', story: '9 / 16', portrait: '3 / 4', landscape: '4 / 3', card: '1.586 / 1', screen: '16 / 9' };

const BODY_LG = {
  fontFamily: 'var(--ui-font-display)',
  fontSize: 'var(--ui-text-body-lg)',
  fontWeight: 'var(--ui-text-body-lg-weight)' as never,
  lineHeight: 'var(--ui-text-body-lg-leading)',
  letterSpacing: 'var(--ui-text-body-lg-tracking)',
};
const LABEL_SM = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-label-sm)',
  fontWeight: 'var(--ui-text-label-sm-weight)' as never,
  lineHeight: 'var(--ui-text-label-sm-leading)',
  letterSpacing: 'var(--ui-text-label-sm-tracking)',
};
const ONE_LINE = { display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: 1, overflow: 'hidden', paddingInline: 'var(--ui-space-xs)' } as const;

export default function ImageOverlay({
  src = '',
  ratio = 'square',
  variant = 'scrim',
  title = 'Abstract background',
  description = 'Photo Library',
  scheme = 'light',
  children = [],
}: {
  /** The picture. Empty shows the well behind it. */
  src?: string;
  ratio?: 'square' | 'story' | 'portrait' | 'landscape' | 'card' | 'screen';
  /** Scrim holds a caption at the bottom. Full covers the picture and centres one action. */
  variant?: 'scrim' | 'full';
  /** The caption's first line. Empty hides it. Not drawn in Full. */
  title?: string;
  /** The caption's second line. Empty hides it. Not drawn in Full. */
  description?: string;
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
  /** A Badge over the caption, or the action in Full. */
  children?: JSX.Element[];
}) {
  return (
    <div
      layer-name="Image overlay"
      style={{
        position: 'relative',
        flexShrink: 0,
        boxSizing: 'border-box',
        width: '100%',
        aspectRatio: RATIO[ratio],
        overflow: 'clip',
        borderRadius: 'var(--ui-radius-md)',
        backgroundColor: WELL[scheme],
      }}
    >
      {src && <img layer-name="Picture" src={src} alt="" style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover' }} />}
      {variant === 'full' && (
        <div
          layer-name="Veil"
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 'var(--ui-space-sm)',
            padding: 'var(--ui-space-md)',
            backgroundColor: VEIL,
            backdropFilter: 'blur(8px)',
          }}
        >
          {children}
        </div>
      )}
      {variant === 'scrim' && (
        <div layer-name="Veil" style={{ position: 'absolute', right: 0, bottom: 0, left: 0, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
          <div layer-name="Fade" style={{ flexShrink: 0, width: '100%', height: 'var(--ui-space-2xl)', backgroundImage: 'linear-gradient(to bottom, ' + CLEAR + ' 0%, ' + VEIL + ' 100%)' }} />
          <div layer-name="Content" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 'var(--ui-space-sm)', paddingInline: 'var(--ui-space-sm)', paddingBottom: 'var(--ui-space-md)', backgroundColor: VEIL }}>
            {children}
            {title && (
              <div layer-name="Title" style={{ ...BODY_LG, ...ONE_LINE, color: 'var(--ui-text-on-media)' }}>
                {title}
              </div>
            )}
            {description && (
              <div layer-name="Description" style={{ ...LABEL_SM, ...ONE_LINE, color: 'var(--ui-text-on-media-muted)' }}>
                {description}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
