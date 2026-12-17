// ImageUpload.Grid as a Paper component: a view of image-upload.tsx (ADR 0034),
// not distributed. Thumbnails in it are 92px, set on each one.
import ImageUploadAdd from './image-upload-add.paper.tsx';

const COLOR = {
  light: { fill: 'var(--ui-bg-surface)', edge: 'var(--ui-border-subtle)' },
  dark: { fill: 'var(--ui-dark-bg-surface)', edge: 'var(--ui-dark-border-subtle)' },
};

export default function ImageUploadGrid({
  scheme = 'light',
  children = [<ImageUploadAdd key="add" />],
}: {
  /** Paper only. In code this comes from the page. Set it on what is inside too. */
  scheme?: 'light' | 'dark';
  /** Thumbnails, and the add tile last. */
  children?: JSX.Element[];
}) {
  const c = COLOR[scheme];

  return (
    <div
      layer-name="Image upload grid"
      style={{
        display: 'flex',
        alignItems: 'center',
        flexShrink: 0,
        boxSizing: 'border-box',
        width: '100%',
        gap: 'var(--ui-space-sm)',
        padding: 'var(--ui-space-sm)',
        border: '1.5px solid ' + c.edge,
        borderRadius: 'var(--ui-radius-lg)',
        backgroundColor: c.fill,
      }}
    >
      {children}
    </div>
  );
}
