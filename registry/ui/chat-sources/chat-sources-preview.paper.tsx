// The preview a ChatSources.Citation opens, as a Paper component: a view of
// chat-sources.tsx (ADR 0034), not distributed. Place it 4px under the citation.
// The shadow is --ui-shadow-md, which Paper cannot hold as a token.
import Button from '../button/button.paper.tsx';

const COLOR = {
  light: {
    fill: 'var(--ui-bg-elevated)',
    edge: 'var(--ui-border-subtle)',
    primary: 'var(--ui-text-primary)',
    secondary: 'var(--ui-text-secondary)',
    muted: 'var(--ui-text-muted)',
    disabled: 'var(--ui-text-disabled)',
    link: 'var(--ui-text-link)',
    shadowFar: 'color-mix(in srgb, var(--ui-text-primary) 14%, transparent)',
    shadowNear: 'color-mix(in srgb, var(--ui-text-primary) 8%, transparent)',
  },
  dark: {
    fill: 'var(--ui-dark-bg-elevated)',
    edge: 'var(--ui-dark-border-subtle)',
    primary: 'var(--ui-dark-text-primary)',
    secondary: 'var(--ui-dark-text-secondary)',
    muted: 'var(--ui-dark-text-muted)',
    disabled: 'var(--ui-dark-text-disabled)',
    link: 'var(--ui-dark-text-link)',
    shadowFar: 'color-mix(in srgb, var(--ui-dark-bg-base) 22.4%, transparent)',
    shadowNear: 'color-mix(in srgb, var(--ui-dark-bg-base) 12.8%, transparent)',
  },
};

const LABEL_MD = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-label-md)',
  fontWeight: 'var(--ui-text-label-md-weight)' as never,
  lineHeight: 'var(--ui-text-label-md-leading)',
  letterSpacing: 'var(--ui-text-label-md-tracking)',
};
const LABEL_SM = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-label-sm)',
  fontWeight: 'var(--ui-text-label-sm-weight)' as never,
  lineHeight: 'var(--ui-text-label-sm-leading)',
  letterSpacing: 'var(--ui-text-label-sm-tracking)',
};
const BODY_SM = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-body-sm)',
  fontWeight: 'var(--ui-text-body-sm-weight)' as never,
  lineHeight: 'var(--ui-text-body-sm-leading)',
  letterSpacing: 'var(--ui-text-body-sm-tracking)',
};
const CAPTION = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-caption)',
  fontWeight: 'var(--ui-text-caption-weight)' as never,
  lineHeight: 'var(--ui-text-caption-leading)',
  letterSpacing: 'var(--ui-text-caption-tracking)',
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
// Griddy LinkBroken.
const BROKEN =
  'M11.25 2h1.5v3h-1.5V2Zm5.795 15H15v-1.5h2.045c1.93 0 3.5-1.57 3.5-3.5s-1.57-3.5-3.5-3.5H15V7h2.045c2.755 0 5 2.245 5 5s-2.245 5-5 5ZM17 11.25H7v1.5h10v-1.5Zm-.778-8.533-2 2.002 1.06 1.06 2.001-2.001-1.06-1.06ZM6.955 17H9v-1.5H6.955c-1.93 0-3.5-1.57-3.5-3.5s1.57-3.5 3.5-3.5H9V7H6.955c-2.755 0-5 2.245-5 5s2.245 5 5 5Zm.824-14.28L6.718 3.782l2.001 2.001 1.06-1.06-2-2.001ZM11.25 19h1.5v3h-1.5v-3Zm-2.53-.78-2.002 2.002 1.06 1.06 2.002-2-1.06-1.061Zm5.501 1.058 1.061-1.06 2.001 2-1.06 1.061-2.002-2Z';
// Griddy LinkExternal.
const EXTERNAL =
  'M18.25 19.5c.69 0 1.25-.56 1.25-1.25V12.5H21v5.75A2.755 2.755 0 0 1 18.25 21H5.75A2.755 2.755 0 0 1 3 18.25V5.75A2.755 2.755 0 0 1 5.75 3h5.75v1.5H5.75c-.69 0-1.25.56-1.25 1.25v12.5c0 .69.56 1.25 1.25 1.25h12.5ZM13.5 3h6.25c.69 0 1.25.56 1.25 1.25v6.25h-1.5V5.59l-7.955 8.425-1.09-1.03 8.01-8.485H13.5V3Z';
// Griddy ArrowRight.
const INSIDE =
  'M20.675 11.115 14.53 4.97l-1.06 1.06 5.22 5.22H3v1.5h15.69l-5.22 5.22 1.06 1.06 6.145-6.145a1.258 1.258 0 0 0 0-1.77Z';
// Griddy ChevronLeftSmall.
const PREVIOUS =
  'm14.22 18.78-5.895-5.895a1.258 1.258 0 0 1 0-1.77L14.22 5.22l1.06 1.06L9.56 12l5.72 5.72-1.06 1.06Z';
// Griddy ChevronRightSmall.
const NEXT =
  'm9.78 18.78-1.06-1.06L14.44 12 8.72 6.28l1.06-1.06 5.895 5.895c.485.485.485 1.28 0 1.77L9.78 18.78Z';

const KIND = { web: WEB, file: FILE, brandAsset: BRAND_ASSET, libraryItem: LIBRARY_ITEM };

export default function SourcePreview({
  title = 'Launch notes',
  excerpt = 'The spring collection opens in three cities on the same day, with one set of pictures for all of them.',
  origin = 'Brand library',
  kind = 'web',
  number = '1',
  actionLabel = 'Open source',
  isLinked = true,
  isExternal = true,
  isUnavailable = false,
  page = 1,
  count = 1,
  scheme = 'light',
}: {
  title?: string;
  /** Three lines at most. Empty hides it; in code, leave it out. */
  excerpt?: string;
  /** Where it is from. When it is unavailable, say that here; code has a label for it. */
  origin?: string;
  kind?: 'web' | 'file' | 'brandAsset' | 'libraryItem';
  /** In code it comes from the order. */
  number?: string;
  /** The link at the bottom. */
  actionLabel?: string;
  /** Whether it opens something. In code it does when it has an href. */
  isLinked?: boolean;
  /** Opens outside the app. In code a web source is, unless you say otherwise. */
  isExternal?: boolean;
  isUnavailable?: boolean;
  /** Which of the citation's sources this is. */
  page?: number;
  /** How many sources the citation has. More than one shows the two buttons. */
  count?: number;
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
}) {
  const c = COLOR[scheme];
  const isLink = isLinked && !isUnavailable;
  const getArrow = (path: string, isOff: boolean) => (
    <svg layer-name="Arrow" width="16" height="16" viewBox="0 0 24 24" fill={isOff ? c.disabled : c.secondary}>
      <path d={path} />
    </svg>
  );

  return (
    <div
      layer-name="Source preview"
      style={{
        display: 'flex',
        flexDirection: 'column',
        boxSizing: 'border-box',
        width: 320,
        gap: 'var(--ui-space-md)',
        padding: 'var(--ui-space-lg)',
        border: '1px solid ' + c.edge,
        borderRadius: 'var(--ui-radius-lg)',
        backgroundColor: c.fill,
        boxShadow: '0 1px 3px ' + c.shadowFar + ', 0 0.5px 1.5px ' + c.shadowNear,
      }}
    >
      <div layer-name="Source" style={{ display: 'flex', alignItems: 'center', gap: 'var(--ui-space-sm)' }}>
        <svg layer-name="Kind" width="16" height="16" viewBox="0 0 24 24" fill={c.muted} style={{ flexShrink: 0 }}>
          <path d={isUnavailable ? BROKEN : KIND[kind]} fillRule="evenodd" />
        </svg>
        <span layer-name="Origin" style={{ ...CAPTION, flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: c.muted }}>
          {origin}
        </span>
        <span layer-name="Number" style={{ ...CAPTION, flexShrink: 0, fontVariantNumeric: 'tabular-nums', color: c.muted }}>
          {number}
        </span>
      </div>
      <div layer-name="Text" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--ui-space-xs)' }}>
        <p layer-name="Title" style={{ ...LABEL_MD, margin: 0, color: c.primary }}>
          {title}
        </p>
        {excerpt !== '' && (
          <p layer-name="Excerpt" style={{ ...BODY_SM, display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: 3, margin: 0, overflow: 'hidden', color: c.muted }}>
            {excerpt}
          </p>
        )}
      </div>
      {(isLink || count > 1) && (
        <div layer-name="Foot" style={{ display: 'flex', alignItems: 'center', minHeight: 24, gap: 'var(--ui-space-xs)' }}>
          <div layer-name="Link place" style={{ display: 'flex', alignItems: 'center', flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0 }}>
            {isLink && (
              <span layer-name="Link" style={{ ...LABEL_SM, display: 'flex', alignItems: 'center', gap: 'var(--ui-space-xs)', color: c.link }}>
                {actionLabel}
                <svg layer-name="Link icon" width="12" height="12" viewBox="0 0 24 24" fill={c.link} style={{ flexShrink: 0 }}>
                  <path d={isExternal ? EXTERNAL : INSIDE} fillRule="evenodd" />
                </svg>
              </span>
            )}
          </div>
          {count > 1 && (
            <div layer-name="Pager" style={{ display: 'flex', flexShrink: 0, alignItems: 'center', gap: 'var(--ui-space-xs)' }}>
              <Button variant="ghost" size="sm" isIconOnly scheme={scheme} isDisabled={page <= 1} icon={getArrow(PREVIOUS, page <= 1)} />
              <span layer-name="Page" style={{ ...CAPTION, fontVariantNumeric: 'tabular-nums', color: c.muted }}>
                {page + ' / ' + count}
              </span>
              <Button variant="ghost" size="sm" isIconOnly scheme={scheme} isDisabled={page >= count} icon={getArrow(NEXT, page >= count)} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
