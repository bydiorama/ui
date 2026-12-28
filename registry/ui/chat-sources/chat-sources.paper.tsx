// ChatSources as a Paper component: a view of chat-sources.tsx (ADR 0034), not
// distributed. In code the sources are an array on ChatSources.Provider; here the
// rows and the cards are layers. With one source, use a Source row with no number.
import StatusMatrix from '../status-matrix/status-matrix.paper.tsx';
import SourceCard from './chat-sources-card.paper.tsx';
import SourceRow from './chat-sources-row.paper.tsx';

const COLOR = {
  light: {
    base: 'var(--ui-bg-base)',
    elevated: 'var(--ui-bg-elevated)',
    sunken: 'var(--ui-bg-sunken)',
    hover: 'var(--ui-bg-hover)',
    focus: 'var(--ui-border-focus)',
    secondary: 'var(--ui-text-secondary)',
    muted: 'var(--ui-text-muted)',
  },
  dark: {
    base: 'var(--ui-dark-bg-base)',
    elevated: 'var(--ui-dark-bg-elevated)',
    sunken: 'var(--ui-dark-bg-sunken)',
    hover: 'var(--ui-dark-bg-hover)',
    focus: 'var(--ui-dark-border-focus)',
    secondary: 'var(--ui-dark-text-secondary)',
    muted: 'var(--ui-dark-text-muted)',
  },
};

const LABEL_MD = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-label-md)',
  fontWeight: 'var(--ui-text-label-md-weight)' as never,
  lineHeight: 'var(--ui-text-label-md-leading)',
  letterSpacing: 'var(--ui-text-label-md-tracking)',
};

// Griddy Globe.
const WEB =
  'M12 2C6.485 2 2 6.485 2 12s4.485 10 10 10 10-4.485 10-10S17.515 2 12 2Zm0 18.245A11.783 11.783 0 0 1 9.76 17.2a12.566 12.566 0 0 1 4.48 0A11.783 11.783 0 0 1 12 20.245Zm0-4.745c-1.03 0-1.975.115-2.845.29-.32-.895-.55-1.915-.62-3.04h6.935a11.252 11.252 0 0 1-.62 3.04 14.34 14.34 0 0 0-2.845-.29H12Zm-3.465-4.25c.075-1.125.3-2.145.62-3.04.87.175 1.815.29 2.845.29 1.03 0 1.975-.115 2.845-.29.32.895.55 1.915.62 3.04H8.53h.005ZM12 7c-.805 0-1.545-.075-2.24-.2A11.783 11.783 0 0 1 12 3.755c.545.525 1.47 1.55 2.24 3.045-.695.12-1.435.2-2.24.2Zm2.045-3.24c1.365.34 2.6 1.01 3.62 1.92-.55.275-1.19.54-1.915.765a13.067 13.067 0 0 0-1.7-2.685h-.005Zm-5.79 2.685c-.73-.225-1.365-.49-1.915-.765a8.48 8.48 0 0 1 3.62-1.92c-.56.68-1.175 1.58-1.7 2.685h-.005ZM7.68 7.84a12.874 12.874 0 0 0-.645 3.41H3.54c.145-1.66.77-3.18 1.735-4.43.665.36 1.47.72 2.405 1.02Zm-.645 4.91c.07 1.26.305 2.405.645 3.41-.935.295-1.74.66-2.405 1.02a8.433 8.433 0 0 1-1.735-4.43h3.495Zm1.22 4.805a13.067 13.067 0 0 0 1.7 2.685 8.538 8.538 0 0 1-3.62-1.92c.55-.275 1.19-.54 1.915-.765h.005Zm7.49 0c.73.225 1.365.49 1.915.765a8.48 8.48 0 0 1-3.62 1.92c.56-.68 1.175-1.58 1.7-2.685h.005Zm.575-1.395c.34-1.005.575-2.15.645-3.41h3.495a8.433 8.433 0 0 1-1.735 4.43 14.13 14.13 0 0 0-2.405-1.02Zm.645-4.91a12.874 12.874 0 0 0-.645-3.41 13.74 13.74 0 0 0 2.405-1.02 8.433 8.433 0 0 1 1.735 4.43h-3.495Z';
// Griddy Image.
const FILE =
  'M5.75 3h12.5A2.755 2.755 0 0 1 21 5.75v12.5A2.755 2.755 0 0 1 18.25 21H5.75A2.755 2.755 0 0 1 3 18.25V5.75A2.755 2.755 0 0 1 5.75 3Zm12.5 1.5H5.75c-.69 0-1.25.56-1.25 1.25v11.19l3.865-3.865a1.258 1.258 0 0 1 1.77 0L11.5 14.44l4.115-4.115a1.258 1.258 0 0 1 1.77 0L19.5 12.44V5.75c0-.69-.56-1.25-1.25-1.25Zm-12.5 15h12.5v.005c.69 0 1.25-.56 1.25-1.25v-3.69l-3-3-5 5-2.25-2.25-4.57 4.57c.215.365.61.615 1.07.615ZM11 8.5a2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1 5 0Zm-1.5 0c0-.55-.45-1-1-1s-1 .45-1 1 .45 1 1 1 1-.45 1-1Z';
// Griddy FileText.
const BRAND_ASSET =
  'M13.56 2H4v20h16V8.44L13.56 2ZM14 4.56 17.44 8H14V4.56ZM5.5 20.5v-17h7v4.75c0 .69.56 1.25 1.25 1.25h4.75v11h-13ZM13 16H7.5v1.5H13V16Zm-5.5-3.5h9V14h-9v-1.5Z';
// Griddy PdfFile.
const LIBRARY_ITEM =
  'M12.5 3.505h-7V12H4V2h9.56L20 8.44V12h-1.5V9.5h-4.75c-.69 0-1.25-.56-1.25-1.25V3.505ZM17.44 8 14 4.56V8h3.44ZM4 13.5h3.75c.69 0 1.25.56 1.25 1.25v3C9 18.44 8.44 19 7.75 19H5.5v3H4v-8.5Zm1.5 4h2V15h-2v2.5Zm8.25-4H10V22h3.75c.69 0 1.25-.56 1.25-1.25v-6c0-.69-.56-1.25-1.25-1.25Zm6.75 0V15h-3v2.5H20V19h-2.5v3H16v-8.5h4.5Zm-7 7h-2V15h2v5.5Z';
// Griddy ChevronDown.
const CHEVRON =
  'M12 16.54c-.32 0-.64-.12-.885-.365L3.97 9.03l1.06-1.06L12 14.94l6.97-6.97 1.06 1.06-7.145 7.145a1.245 1.245 0 0 1-.885.365Z';

// The kinds behind the discs, in text: three at most, each once.
function getKinds(text: string): string[] {
  return text
    .split(',')
    .map((part) => part.trim())
    .filter((part, i, all) => part !== '' && all.indexOf(part) === i)
    .slice(0, 3);
}

export default function ChatSources({
  label = '5 sources',
  layout = 'list',
  isOpen = false,
  isGathering = false,
  kinds = 'web, file, brandAsset',
  moreLabel = '+3 more',
  state = 'rest',
  scheme = 'light',
  sources = [
    <SourceRow key="1" scheme={scheme} />,
    <SourceRow key="2" scheme={scheme} number="2" kind="file" title="Spring cover picture" origin="Image library" isExternal={false} />,
    <SourceRow key="3" scheme={scheme} number="3" kind="brandAsset" title="Voice and tone" isExternal={false} />,
  ],
  cards = [
    <SourceCard key="1" scheme={scheme} />,
    <SourceCard key="2" scheme={scheme} number="2" kind="file" title="Spring cover picture" origin="Image library" />,
  ],
}: {
  label?: string;
  /** Cards shows a few of them while it is folded. */
  layout?: 'list' | 'cards';
  isOpen?: boolean;
  /** While the sources arrive. */
  isGathering?: boolean;
  /** The icons on the folded line or on the last card, as in web, file, brandAsset, libraryItem. Code takes them from the sources. */
  kinds?: string;
  /** Cards only: the last card. Empty hides it. In code it is a function of how many are left. */
  moreLabel?: string;
  /** Paper only. Of the folded line or the last card. In code this comes from the pointer and keyboard. */
  state?: 'rest' | 'hover' | 'focus';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
  /** Source rows, when it is open. For one source, use a Source row by itself. */
  sources?: JSX.Element[];
  /** Source cards, when it is folded. */
  cards?: JSX.Element[];
}) {
  const c = COLOR[scheme];
  const isCards = layout === 'cards' && !isOpen;
  const ring = state === 'focus' ? { outline: '2px solid ' + c.focus, outlineOffset: '2px' } : {};
  const text = (
    <span layer-name="Label" style={{ ...LABEL_MD, color: c.secondary }}>
      {label}
    </span>
  );
  const discs = (
    <div layer-name="Kinds" style={{ display: 'flex', flexShrink: 0, alignItems: 'center' }}>
      {getKinds(kinds).map((kind, i) => (
        <div
          key={kind}
          layer-name="Disc"
          style={{
            display: 'flex',
            flexShrink: 0,
            alignItems: 'center',
            justifyContent: 'center',
            width: 20,
            height: 20,
            marginLeft: i > 0 ? -6 : 0,
            borderRadius: 'var(--ui-radius-full)',
            backgroundColor: isCards ? c.sunken : c.elevated,
            boxShadow: '0 0 0 2px ' + (isCards ? c.elevated : c.base),
          }}
        >
          <svg layer-name="Kind" width="12" height="12" viewBox="0 0 24 24" fill={c.muted}>
            <path d={kind === 'web' ? WEB : kind === 'file' ? FILE : kind === 'brandAsset' ? BRAND_ASSET : LIBRARY_ITEM} fillRule="evenodd" />
          </svg>
        </div>
      ))}
    </div>
  );

  return (
    <div layer-name="Chat sources" style={{ display: 'flex', flexDirection: 'column', boxSizing: 'border-box', width: '100%', gap: 'var(--ui-space-sm)' }}>
      {isGathering && (
        <div layer-name="Gathering" style={{ display: 'flex', alignItems: 'center', height: 20, gap: 'var(--ui-space-sm)' }}>
          <StatusMatrix scheme={scheme} size="sm" />
          {text}
        </div>
      )}
      {!isGathering && isCards && (
        <div layer-name="Cards" style={{ display: 'flex', minWidth: 0, gap: 'var(--ui-space-sm)' }}>
          {cards}
          {moreLabel !== '' && (
            <div
              layer-name="More"
              style={{
                display: 'flex',
                flexDirection: 'column',
                flexGrow: 1,
                flexShrink: 1,
                flexBasis: 0,
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                boxSizing: 'border-box',
                minWidth: 0,
                height: 96,
                padding: 'var(--ui-space-md)',
                borderRadius: 'var(--ui-radius-md)',
                backgroundColor: state === 'hover' ? c.hover : c.elevated,
                ...ring,
              }}
            >
              {discs}
              <span layer-name="More label" style={{ ...LABEL_MD, color: c.secondary }}>
                {moreLabel}
              </span>
            </div>
          )}
        </div>
      )}
      {!isGathering && !isCards && (
        <div
          layer-name="Summary"
          style={{ display: 'flex', alignSelf: 'flex-start', alignItems: 'center', minHeight: 20, gap: 'var(--ui-space-sm)', borderRadius: 'var(--ui-radius-sm)', ...ring }}
        >
          {!isOpen && discs}
          {text}
          <svg layer-name="Chevron" width="12" height="12" viewBox="0 0 24 24" fill={c.muted} style={{ flexShrink: 0 }}>
            <path d={CHEVRON} transform={isOpen ? 'rotate(180 12 12)' : 'rotate(0 12 12)'} />
          </svg>
        </div>
      )}
      {!isGathering && isOpen && (
        <div layer-name="Sources" style={{ display: 'flex', flexDirection: 'column' }}>
          {sources}
        </div>
      )}
    </div>
  );
}
