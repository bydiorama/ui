import { lazy, Suspense, useEffect, useRef, useState, useSyncExternalStore, type ComponentType, type CSSProperties } from "react";
import { Tabs } from "@/ui/tabs";
import ImageLibraryExample from "./examples/image-library";
import PhoneImageLibrary from "./examples/phone/image-library";

/** The first screen ships in the page's HTML; the rest load when asked for,
 *  and are fetched in the background once the stage is on screen. Each has a
 *  desktop and a phone form, and a window only fetches the form it shows. */
const loaders = {
  "creative-editor": () => import("./examples/creative-editor"),
  "ai-workspace": () => import("./examples/ai-workspace"),
  "finance-operations": () => import("./examples/finance-operations"),
  "docs-editor": () => import("./examples/docs-editor"),
};
const phoneLoaders = {
  "creative-editor": () => import("./examples/phone/creative-editor"),
  "ai-workspace": () => import("./examples/phone/ai-workspace"),
  "finance-operations": () => import("./examples/phone/finance-operations"),
  "docs-editor": () => import("./examples/phone/docs-editor"),
};
type Loaded = keyof typeof loaders;
const lazyAll = (set: Record<Loaded, () => Promise<{ default: ComponentType }>>) => ({
  "creative-editor": lazy(set["creative-editor"]),
  "ai-workspace": lazy(set["ai-workspace"]),
  "finance-operations": lazy(set["finance-operations"]),
  "docs-editor": lazy(set["docs-editor"]),
});
const lazyScreens = lazyAll(loaders);
const lazyPhoneScreens = lazyAll(phoneLoaders);

interface UseCase {
  value: string;
  Screen: ComponentType;
  PhoneScreen: ComponentType;
  /** The tab's name, and the sentence that says what the picture shows. */
  wide: { label: string; about: string };
  /** The phone's, whose tabs also come in their own order. */
  phone: { label: string; about: string; order: number };
}

const useCases: UseCase[] = [
  {
    value: "image-library", Screen: ImageLibraryExample, PhoneScreen: PhoneImageLibrary,
    wide: { label: "Image Library", about: "A studio's image archive: folders, a searchable grid filtered by tag, and an image with pinned notes." },
    phone: { order: 0, label: "Image library", about: "A studio's image archive on a phone: a grid filtered by tag, and a drawer with the selected image's notes." },
  },
  {
    value: "creative-editor", Screen: lazyScreens["creative-editor"], PhoneScreen: lazyPhoneScreens["creative-editor"],
    wide: { label: "Creative Editor", about: "A design editor: pages and formats, a canvas with a selected text layer and its toolbar, and the layer's settings." },
    phone: { order: 3, label: "Creative editor", about: "A design editor on a phone: a business card with its name selected, and a drawer with the text's style." },
  },
  {
    value: "ai-workspace", Screen: lazyScreens["ai-workspace"], PhoneScreen: lazyPhoneScreens["ai-workspace"],
    wide: { label: "AI Workspace", about: "A coding agent's inbox: each task's status, its plan ticked off step by step, the changes it made with a diff, and a reply box. Nothing is merged until you approve." },
    phone: { order: 1, label: "AI workspace", about: "A coding agent's task on a phone: the request, the steps it took, and a merge waiting for approval." },
  },
  {
    value: "finance-operations", Screen: lazyScreens["finance-operations"], PhoneScreen: lazyPhoneScreens["finance-operations"],
    wide: { label: "Financial Dashboard", about: "A finance app's receivables: a navigation rail, a filterable table of invoices and the selected invoice's activity." },
    phone: { order: 2, label: "Finance operations", about: "A finance app's receivables on a phone: the outstanding total by age, and a list of invoices with their status." },
  },
  {
    value: "docs-editor", Screen: lazyScreens["docs-editor"], PhoneScreen: lazyPhoneScreens["docs-editor"],
    wide: { label: "Docs Editor", about: "A docs editor: a page on payment reminders, a suggested rewrite of the selected paragraph, and an assistant thread beside it." },
    phone: { order: 4, label: "Docs editor", about: "A docs editor on a phone: a page on payment reminders, with a suggested rewrite under the selected paragraph." },
  },
];
const phoneUseCases = [...useCases].sort((a, b) => a.phone.order - b.phone.order);

/** The desktop screens are laid out for this box. Narrower stages scale the
 *  whole window down; a phone shows the phone screen instead. */
const CANVAS = { width: 960, height: 562 };

/** The narrow layout, as home.css draws it. `null` until hydrated: the HTML
 *  carries both forms of the first screen, and CSS shows the right one. */
const PHONE = "(max-width: 700px)";
const subscribe = (onChange: () => void) => {
  const query = window.matchMedia(PHONE);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};
const useIsPhone = () => useSyncExternalStore<boolean | null>(subscribe, () => window.matchMedia(PHONE).matches, () => null);

export function UseCaseStage() {
  const isPhone = useIsPhone();
  const [value, setValue] = useState<string>(useCases[0]!.value);
  const frame = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    if (isPhone === null) return;
    const set = isPhone ? phoneLoaders : loaders;
    const preload = () => Object.values(set).forEach(load => void load());
    const hasIdle = typeof window.requestIdleCallback === "function";
    const idle = hasIdle ? window.requestIdleCallback(preload) : window.setTimeout(preload, 1500);
    return () => { if (hasIdle) window.cancelIdleCallback(idle); else window.clearTimeout(idle); };
  }, [isPhone]);

  useEffect(() => {
    const element = frame.current;
    if (!element || isPhone) return;
    const observer = new ResizeObserver(([entry]) => setScale(Math.min(1, entry!.contentRect.width / CANVAS.width)));
    observer.observe(element);
    return () => observer.disconnect();
  }, [isPhone]);

  return (
    // Keyed, because the phone's tabs come in another order: the list is
    // built again rather than reordered under its arrow keys.
    <Tabs key={isPhone ? "phone" : "wide"} value={value} onValueChange={setValue} variant="ghost" className="use-case-tabs">
      <Tabs.List aria-label="Example screens" className="use-case-list">
        {(isPhone ? phoneUseCases : useCases).map(({ value: key, wide, phone }) => (
          <Tabs.Tab key={key} value={key} style={{ "--phone-order": phone.order } as CSSProperties}>
            <span className="use-case-wide">{wide.label}</span>
            <span className="use-case-phone">{phone.label}</span>
          </Tabs.Tab>
        ))}
      </Tabs.List>
      <div className="use-case-stage">
      <div className="use-case-window">
        <div ref={frame} className="use-case-frame" style={{ "--frame-height": `${CANVAS.height * scale}px` } as CSSProperties}>
          {useCases.map(({ value: key, wide, phone, Screen, PhoneScreen }) => (
            <Tabs.Panel key={key} value={key} className="use-case-panel" aria-label={`${(isPhone ? phone : wide).label} example`}>
              {/* The screen is a picture of an app, not one: inert keeps its
                  dozen controls out of the tab order (and out of the
                  accessibility tree), so the keyboard goes from the tabs to
                  the next section. The sentence says what it shows. */}
              {isPhone !== true && (
                <div className="use-case-wide">
                  <p className="sr-only">{wide.about}</p>
                  <div inert className="use-case-canvas" style={{ width: CANVAS.width, height: CANVAS.height, transform: scale < 1 ? `scale(${scale})` : undefined }}>
                    <Suspense fallback={<div className="use-case-loading" aria-busy="true" />}>
                      <Screen />
                    </Suspense>
                  </div>
                </div>
              )}
              {isPhone !== false && (
                <div className="use-case-phone">
                  <p className="sr-only">{phone.about}</p>
                  <div inert className="use-case-phone-screen">
                    <Suspense fallback={<div className="use-case-loading" aria-busy="true" />}>
                      <PhoneScreen />
                    </Suspense>
                  </div>
                </div>
              )}
            </Tabs.Panel>
          ))}
        </div>
      </div>
      </div>
    </Tabs>
  );
}
