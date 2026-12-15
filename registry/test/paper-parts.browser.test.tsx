/**
 * Do the composed Paper components look like the components? (ADR 0034)
 *
 * The same check as `paper.browser.test.tsx`, for the parts built from other
 * parts. A panel that opens in a portal is opened inside its own half, so it
 * takes that half's scheme, and one at a time, so each has the whole viewport.
 */
import { beforeAll, describe, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { act, useEffect, useRef, useState, type ReactElement } from "react";
import { Plus } from "griddy-icons";

import { Banner, type BannerProps } from "@/ui/banner/banner.tsx";
import { Button } from "@/ui/button/button.tsx";
import { EmptyState } from "@/ui/empty-state/empty-state.tsx";
import { Menu } from "@/ui/menu/menu.tsx";
import { Toast, useToast, type ToastOptions } from "@/ui/toast/toast.tsx";
import { Tooltip } from "@/ui/tooltip/tooltip.tsx";

import PaperBannerAction from "../ui/banner/banner-action.paper.tsx";
import PaperBanner from "../ui/banner/banner.paper.tsx";
import PaperButton from "../ui/button/button.paper.tsx";
import PaperEmptyState from "../ui/empty-state/empty-state.paper.tsx";
import PaperMenuGroup from "../ui/menu/menu-group.paper.tsx";
import PaperMenuItem from "../ui/menu/menu-item.paper.tsx";
import PaperMenuSeparator from "../ui/menu/menu-separator.paper.tsx";
import PaperMenuSubTrigger from "../ui/menu/menu-sub-trigger.paper.tsx";
import PaperMenu from "../ui/menu/menu.paper.tsx";
import PaperToast from "../ui/toast/toast.paper.tsx";
import PaperTooltip from "../ui/tooltip/tooltip.paper.tsx";
import { BOX, compareText, layer, mount, OUTLINE, PADDING, Report, SCHEMES, unmount, type Case, type Pair } from "./paper-harness.tsx";

// A panel is never wider than the window, and Paper has no window.
beforeAll(() => page.viewport(1280, 900));

const LONG = "Your changes are saved, and everyone on the team can see them from now on.";

/** One part both sides draw, or neither: its box, and its place in the whole. */
function comparePart(report: Report, at: string, shown: Element | null | undefined, match: Element | null, { real, paper }: Pair, props: Parameters<Report["styles"]>[3] = [...BOX, ...PADDING]) {
  report.value(`${at} drawn`, String(Boolean(shown)), String(Boolean(match)));
  if (!shown || !match) return;
  report.rect(at, shown, match, real, paper);
  report.styles(at, shown, match, props);
}

/** Every icon in order: its place, its shape, and its colour where the component picks it. */
function compareIcons(report: Report, at: string, { real, paper }: Pair) {
  const [icons, drawn] = [real, paper].map((side) => [...side.querySelectorAll('svg:not([layer-name="Spinner"])')]) as [Element[], Element[]];
  report.value(`${at} icons`, String(icons.length), String(drawn.length));
  icons.forEach((icon, i) => {
    const match = drawn[i];
    if (!match) return;
    report.rect(`${at} icon ${i}`, icon, match, real, paper);
    report.value(`${at} icon ${i} shape`, icon.querySelector("path")!.getAttribute("d")!, match.querySelector("path")!.getAttribute("d")!);
    // A slot's icon keeps its own colour in Paper; only the component's own are compared.
    if (match.hasAttribute("layer-name")) report.value(`${at} icon ${i} colour`, getComputedStyle(icon.querySelector("path")!).fill, getComputedStyle(match.querySelector("path")!).fill);
  });
}

/** Renders a panel whose portal lands in this element instead of the body. */
function Inside({ children }: { children: (container: HTMLElement) => ReactElement }) {
  const [element, setElement] = useState<HTMLElement | null>(null);
  return <div ref={setElement} style={{ width: "100%" }}>{element && children(element)}</div>;
}

/** Opens the panels one by one and hands each to `compare` with the panel itself as the real side. */
async function eachPanel(scheme: (typeof SCHEMES)[number], slot: string, cases: Case[], compare: (pair: Pair) => Promise<void> | void) {
  for (const one of cases) {
    const [pair] = await mount(scheme, [one]);
    const find = () => pair!.real.querySelector<HTMLElement>(`[data-slot="${slot}"]`);
    for (let i = 0; i < 40 && !find(); i++) await act(async () => new Promise((done) => setTimeout(done, 25)));
    const real = find();
    if (!real) throw new Error(`${one.name}: the panel never opened`);
    await compare({ ...pair!, real });
    await unmount();
  }
}

// ── Banner ──────────────────────────────────────────────────────────────────

const INTENTS = ["neutral", "info", "success", "warning", "danger"] as const;

describe.each(SCHEMES)("Banner in %s", (scheme) => {
  // Wide, because below 480px the code moves the action under the message.
  const wide = (ui: ReactElement) => <div style={{ width: 640, flexShrink: 0 }}>{ui}</div>;
  const compareBanner = (report: Report, outer: Pair) => {
    const pair = { ...outer, real: outer.real.firstElementChild as HTMLElement, paper: outer.paper.firstElementChild as HTMLElement };
    const { name, real, paper } = pair;
    report.rect(name, real, paper, real, paper);
    report.styles(name, real, paper, ["backgroundColor", "boxShadow", "borderTopLeftRadius", "paddingLeft", "paddingTop"]);
    compareText(report, `${name} title`, real.querySelector('[data-slot="banner-title"]'), layer(paper, "Title"), pair);
    compareText(report, `${name} message`, real.querySelector('[data-slot="banner-message"]'), layer(paper, "Message"), pair);
    comparePart(report, `${name} dismiss`, real.querySelector('[data-slot="banner-dismiss"]'), layer(paper, "Dismiss"), pair);
    const action = layer(paper, "Action")?.firstElementChild ?? null;
    comparePart(report, `${name} action`, real.querySelector('[data-slot="banner-action"]'), action, pair);
    compareText(report, `${name} action label`, real.querySelector('[data-slot="banner-action"]'), action && layer(action, "Label"), pair);
    compareIcons(report, name, pair);
  };

  test("every intent, with each part present and absent", async () => {
    const report = new Report();
    const FORMS = [{}, { icon: true }, { dismiss: true }, { icon: true, title: true }, { title: true, action: true }, { action: true }, { icon: true, title: true, action: true, dismiss: true }, { icon: true, dismiss: true }, { title: true, dismiss: true }];
    const cases = INTENTS.flatMap((intent) =>
      FORMS.map(({ icon, title, action, dismiss }: { icon?: boolean; title?: boolean; action?: boolean; dismiss?: boolean }): Case => {
        const shared = { intent, ...(title ? { title: "Saved" } : {}), ...(icon ? { icon: <Plus size={16} /> } : {}), ...(dismiss ? { dismissLabel: "Dismiss" } : {}) };
        const real = { ...shared, ...(dismiss ? { onDismiss: () => {} } : {}), ...(action ? { action: <Banner.Action>Review</Banner.Action> } : {}) } as Omit<BannerProps, "children">;
        return {
          name: `Banner ${scheme} ${JSON.stringify({ intent, icon, title, action, dismiss })}`,
          real: wide(<Banner {...(real as BannerProps)}>{LONG}</Banner>),
          paper: wide(<PaperBanner {...shared} {...(action ? { action: <PaperBannerAction intent={intent} scheme={scheme}>Review</PaperBannerAction> } : {})} scheme={scheme}>{LONG}</PaperBanner>),
        };
      }),
    );
    for (const pair of await mount(scheme, cases)) compareBanner(report, pair);
    report.done(cases.length * 20);
  });

  test.each(["hover", "focus"] as const)("the action, %s", async (state) => {
    const report = new Report();
    const cases = INTENTS.map((intent): Case => ({
      name: `Banner.Action ${scheme} ${intent} ${state}`,
      real: wide(<Banner intent={intent} action={<Banner.Action>Review</Banner.Action>}>{LONG}</Banner>),
      paper: wide(<PaperBanner intent={intent} scheme={scheme} action={<PaperBannerAction intent={intent} scheme={scheme} state={state}>Review</PaperBannerAction>}>{LONG}</PaperBanner>),
    }));
    for (const pair of await mount(scheme, cases)) {
      const action = pair.real.querySelector<HTMLElement>('[data-slot="banner-action"]')!;
      if (state === "hover") await userEvent.hover(action);
      else while (document.activeElement !== action) await userEvent.tab();
      compareBanner(report, pair);
      if (state === "focus") report.styles(pair.name, action, layer(pair.paper, "Action")!.firstElementChild!, OUTLINE);
    }
    await userEvent.unhover(document.body);
    report.done(cases.length * 20);
  });
});

// ── Empty state ─────────────────────────────────────────────────────────────

describe.each(SCHEMES)("Empty state in %s", (scheme) => {
  test("with each part present and absent", async () => {
    const report = new Report();
    const FORMS = [{}, { description: LONG }, { icon: <Plus size={16} /> }, { icon: <Plus size={16} />, description: "Files appear here.", hasAction: true }];
    const cases = FORMS.map(({ hasAction, ...form }: { hasAction?: boolean; description?: string; icon?: ReactElement }): Case => ({
      name: `EmptyState ${scheme} ${Object.keys(form)} ${hasAction}`,
      real: <EmptyState title="No files yet" {...form} {...(hasAction ? { action: <Button variant="secondary">Upload</Button> } : {})} />,
      paper: <PaperEmptyState title="No files yet" description="" {...form} {...(hasAction ? { action: <PaperButton variant="secondary" scheme={scheme}>Upload</PaperButton> } : {})} scheme={scheme} />,
    }));
    for (const pair of await mount(scheme, cases)) {
      const { name, real, paper } = pair;
      comparePart(report, name, real, paper, pair);
      comparePart(report, `${name} icon`, real.querySelector('[data-slot="empty-state-icon"]'), layer(paper, "Icon"), pair);
      compareText(report, `${name} title`, real.querySelector('[data-slot="empty-state-title"]'), layer(paper, "Title"), pair);
      compareText(report, `${name} description`, real.querySelector('[data-slot="empty-state-description"]'), layer(paper, "Description"), pair);
      comparePart(report, `${name} action`, real.querySelector('[data-slot="button"]'), layer(paper, "Button"), pair);
      compareIcons(report, name, pair);
    }
    report.done(cases.length * 25);
  });
});

// ── Tooltip ─────────────────────────────────────────────────────────────────

describe.each(SCHEMES)("Tooltip in %s", (scheme) => {
  test("one line, and wrapped", async () => {
    const report = new Report();
    const cases = ["Copy link", `${LONG} ${LONG}`].map((text): Case => ({
      name: `Tooltip ${scheme} ${text.length}`,
      real: (
        <Inside>
          {(container) => (
            <Tooltip isOpen>
              <Tooltip.Trigger render={<Button>Copy</Button>} />
              <Tooltip.Content container={container}>{text}</Tooltip.Content>
            </Tooltip>
          )}
        </Inside>
      ),
      paper: <PaperTooltip scheme={scheme}>{text}</PaperTooltip>,
    }));
    await eachPanel(scheme, "tooltip", cases, (pair) => {
      comparePart(report, pair.name, pair.real, pair.paper, pair);
      compareText(report, `${pair.name} text`, pair.real.querySelector('[data-slot="tooltip-text"]'), layer(pair.paper, "Text"), pair);
    });
    report.done(cases.length * 25);
  });
});

// ── Toast ───────────────────────────────────────────────────────────────────

function OneToast({ options }: { options: ToastOptions }) {
  const toast = useToast();
  const isAdded = useRef(false);
  useEffect(() => {
    if (!isAdded.current) toast.add({ timeout: 0, ...options });
    isAdded.current = true;
  }, [toast, options]);
  return null;
}

describe.each(SCHEMES)("Toast in %s", (scheme) => {
  test("every intent, with each part present and absent", async () => {
    const report = new Report();
    const TOASTS = ["info", "success", "warning", "danger", "loading"] as const;
    const FORMS: { intent?: (typeof TOASTS)[number]; description?: string; action?: string }[] = [
      {}, { description: LONG }, { action: "Undo" },
      ...TOASTS.flatMap((intent) => [{ intent }, { intent, description: LONG, action: "Undo" }]),
    ];
    const cases = FORMS.map((form): Case => {
      const { action, ...rest } = form;
      const options: ToastOptions = { title: "Changes saved", ...rest, ...(action ? { action: { label: action, onClick: () => {} } } : {}) };
      return {
        name: `Toast ${scheme} ${JSON.stringify({ ...form, description: Boolean(form.description) })}`,
        real: (
          <Inside>
            {(container) => (
              <Toast.Provider>
                <OneToast options={options} />
                <Toast.Viewport label="Notifications" dismissLabel="Dismiss" container={container} />
              </Toast.Provider>
            )}
          </Inside>
        ),
        paper: <div style={{ flexShrink: 0 }}><PaperToast title="Changes saved" {...form} scheme={scheme} /></div>,
      };
    });
    await eachPanel(scheme, "toast", cases, (outer) => {
      const pair = { ...outer, paper: outer.paper.firstElementChild as HTMLElement };
      const { name, real, paper } = pair;
      // Base UI sets the height it measured, in whole pixels; the drawing keeps the fraction.
      real.style.height = "auto";
      comparePart(report, name, real, paper, pair, BOX);
      for (const [slot, part] of [["toast-title", "Title"], ["toast-description", "Description"]] as const) {
        compareText(report, `${name} ${part}`, real.querySelector(`[data-slot="${slot}"]`), layer(paper, part), pair);
      }
      comparePart(report, `${name} action`, real.querySelector('[data-slot="toast-action"]'), layer(paper, "Button"), pair);
      comparePart(report, `${name} close`, real.querySelector('[data-slot="toast-close"]'), layer(paper, "Dismiss"), pair);
      const [spinner, drawn] = [real.querySelector('[data-state="shown"] [data-slot="toast-spinner"]'), layer(paper, "Spinner")];
      report.value(`${name} spinner`, String(Boolean(spinner)), String(Boolean(drawn)));
      if (spinner && drawn) {
        report.rect(`${name} spinner`, spinner, drawn, real, paper);
        report.value(`${name} spinner colour`, getComputedStyle(spinner).borderRightColor, getComputedStyle(drawn).stroke);
      }
      // All five glyphs are mounted for the swap; the shown one is the drawn one.
      const [glyph, match] = [real.querySelector('[data-slot="toast-icon"] [data-state="shown"] svg'), layer(paper, "Glyph")];
      report.value(`${name} glyph`, String(Boolean(glyph)), String(Boolean(match)));
      if (glyph && match) {
        report.rect(`${name} glyph`, glyph, match, real, paper);
        report.value(`${name} glyph shape`, glyph.querySelector("path")!.getAttribute("d")!, match.querySelector("path")!.getAttribute("d")!);
        report.value(`${name} glyph colour`, getComputedStyle(glyph).color, getComputedStyle(match).fill);
      }
    });
    report.done(cases.length * 35);
  });
});

// ── Menu ────────────────────────────────────────────────────────────────────

describe.each(SCHEMES)("Menu in %s", (scheme) => {
  const menuCase = (state: "rest" | "hover"): Case => {
    const icon = <Plus size={16} />;
    const at = { scheme } as const;
    return {
      name: `Menu ${scheme} ${state}`,
      real: (
        <Inside>
          {(container) => (
            <Menu isOpen>
              <Menu.Trigger render={<Button>Open</Button>} />
              <Menu.Content container={container}>
                <Menu.Item>Rename</Menu.Item>
                <Menu.Item icon={icon} trailing={icon}>Duplicate</Menu.Item>
                <Menu.Item isDisabled>A row wide enough to widen the panel</Menu.Item>
                <Menu.Separator />
                <Menu.Group label="View">
                  <Menu.Item>List</Menu.Item>
                  <Menu.Sub><Menu.SubTrigger icon={icon}>Move to</Menu.SubTrigger></Menu.Sub>
                  <Menu.Sub><Menu.SubTrigger isDisabled>Share</Menu.SubTrigger></Menu.Sub>
                </Menu.Group>
              </Menu.Content>
            </Menu>
          )}
        </Inside>
      ),
      paper: (
        <PaperMenu {...at}>
          {[
            <PaperMenuItem key="a" {...at} state={state}>Rename</PaperMenuItem>,
            <PaperMenuItem key="b" {...at} icon={icon} trailing={icon}>Duplicate</PaperMenuItem>,
            <PaperMenuItem key="c" {...at} isDisabled>A row wide enough to widen the panel</PaperMenuItem>,
            <PaperMenuSeparator key="d" />,
            <PaperMenuGroup key="e" {...at} label="View">
              {[
                <PaperMenuItem key="a" {...at}>List</PaperMenuItem>,
                <PaperMenuSubTrigger key="b" {...at} icon={icon}>Move to</PaperMenuSubTrigger>,
                <PaperMenuSubTrigger key="c" {...at} isDisabled>Share</PaperMenuSubTrigger>,
              ]}
            </PaperMenuGroup>,
          ]}
        </PaperMenu>
      ),
    };
  };

  test.each(["rest", "hover"] as const)("the panel and its rows, %s", async (state) => {
    const report = new Report();
    await eachPanel(scheme, "menu-content", [menuCase(state)], async (pair) => {
      const { name, real, paper } = pair;
      const rows = [...real.querySelectorAll<HTMLElement>('[data-slot="menu-item"], [data-slot="menu-sub-trigger"]')];
      if (state === "hover") await userEvent.hover(rows[0]!);
      comparePart(report, name, real, paper, pair);
      const drawn = [...paper.querySelectorAll('[layer-name="Menu item"]')];
      report.value(`${name} rows`, String(rows.length), String(drawn.length));
      rows.forEach((row, i) => {
        comparePart(report, `${name} row ${i}`, row, drawn[i]!, pair);
        compareText(report, `${name} row ${i} label`, row.querySelector('[data-slot="menu-item-label"]'), layer(drawn[i]!, "Label"), pair);
        compareIcons(report, `${name} row ${i}`, { name, real: row, paper: drawn[i] as HTMLElement });
      });
      compareText(report, `${name} group label`, real.querySelector('[data-slot="menu-group-label"]'), layer(layer(paper, "Menu group")!, "Label row")!.firstElementChild, pair);
    });
    await userEvent.unhover(document.body);
    report.done(150);
  });
});
