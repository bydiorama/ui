/**
 * Do the Paper components that move the reader around look like the components?
 * (ADR 0034) The same check as `paper.browser.test.tsx`.
 */
import { afterEach, beforeAll, beforeEach, describe, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { act, type ReactElement } from "react";
import { ChevronDown, Home, Plus } from "griddy-icons";

import { NavRail } from "@/ui/nav-rail/nav-rail.tsx";
import { Sidebar } from "@/ui/sidebar/sidebar.tsx";
import { SiteHeader } from "@/ui/site-header/site-header.tsx";

import PaperNavRailItem from "../ui/nav-rail/nav-rail-item.paper.tsx";
import PaperNavRail from "../ui/nav-rail/nav-rail.paper.tsx";
import PaperSidebarHeading from "../ui/sidebar/sidebar-heading.paper.tsx";
import PaperSidebarItem from "../ui/sidebar/sidebar-item.paper.tsx";
import PaperSidebarLayer from "../ui/sidebar/sidebar-layer.paper.tsx";
import PaperSidebarProfile from "../ui/sidebar/sidebar-profile.paper.tsx";
import PaperSidebarSearch from "../ui/sidebar/sidebar-search.paper.tsx";
import PaperSidebarSection from "../ui/sidebar/sidebar-section.paper.tsx";
import PaperSidebar from "../ui/sidebar/sidebar.paper.tsx";
import PaperSiteHeaderMenuItem from "../ui/site-header/site-header-menu-item.paper.tsx";
import PaperSiteHeaderMenu from "../ui/site-header/site-header-menu.paper.tsx";
import PaperSiteHeader from "../ui/site-header/site-header.paper.tsx";
import { compareIcons, comparePart, compareText, layer, mount, Report, SCHEMES, unmount, type Pair } from "./paper-harness.tsx";

beforeAll(() => page.viewport(1280, 900));

const STATES = ["rest", "hover", "focus"] as const;
type State = (typeof STATES)[number];
const settle = () => act(async () => new Promise((done) => setTimeout(done, 100)));
const box = (ui: ReactElement, width = 240) => <div style={{ flexShrink: 0, width }}>{ui}</div>;

/** Mounts one pair in a fixed width, puts the code's side in a state, and hands over the two parts to compare. */
async function inState(scheme: (typeof SCHEMES)[number], name: string, state: State, [real, slot]: [ReactElement, string], [paper, part]: [ReactElement, string], compare: (pair: Pair) => void) {
  const [outer] = await mount(scheme, [{ name: `${name} ${scheme} ${state}`, real: box(real), paper: box(paper) }]);
  const target = outer!.real.querySelector<HTMLElement>(slot)!;
  if (state === "hover") await userEvent.hover(target.querySelector<HTMLElement>('[data-slot="sidebar-section-label"]') ?? target);
  if (state === "focus") await userEvent.tab();
  compare({ ...outer!, real: target, paper: layer(outer!.paper, part) as HTMLElement });
  await userEvent.unhover(document.body);
  await unmount();
}

describe.each(SCHEMES)("Sidebar parts in %s", (scheme) => {
  test.each(STATES)("item, %s", async (state) => {
    const report = new Report();
    for (const isInSection of [false, true])
      for (const [isCurrent, isDisabled] of [[false, false], [true, false], [false, true], [true, true]] as const) {
        const withIcons = !isCurrent;
        const row = <Sidebar.Item href="#a" isCurrent={isCurrent} isDisabled={isDisabled} {...(withIcons ? { icon: <Home />, trailing: <ChevronDown size={16} /> } : {})}>Brand guidelines for the whole of the studio</Sidebar.Item>;
        await inState(
          scheme,
          `Sidebar item ${isInSection ? "in a section" : ""} ${isCurrent ? "current" : ""} ${isDisabled ? "disabled" : ""}`,
          state,
          [isInSection ? <Sidebar.Section label="Brand">{row}</Sidebar.Section> : row, '[data-slot="sidebar-item"]'],
          [
            <PaperSidebarItem scheme={scheme} state={state} isInSection={isInSection} isCurrent={isCurrent} isDisabled={isDisabled} {...(withIcons ? { icon: <Home size={16} />, trailing: <ChevronDown size={16} /> } : {})}>
              Brand guidelines for the whole of the studio
            </PaperSidebarItem>,
            "Sidebar item",
          ],
          (pair) => {
            comparePart(report, pair.name, pair.real, pair.paper, pair);
            compareText(report, `${pair.name} label`, pair.real.querySelector('[data-slot="sidebar-text"]'), layer(pair.paper, "Label"), pair);
            compareIcons(report, pair.name, pair);
          },
        );
      }
    report.done(200);
  });

  test.each(STATES)("section, %s", async (state) => {
    const report = new Report();
    // A label that does nothing has no states.
    for (const [isCollapsible, isOpen] of state === "rest" ? ([[false, true], [true, true], [true, false]] as const) : ([[true, true], [true, false]] as const))
      await inState(
        scheme,
        `Sidebar section ${isCollapsible ? "collapsible" : ""} ${isOpen ? "open" : "closed"}`,
        state,
        [
          <Sidebar.Section label="Brand" icon={<Plus />} isCollapsible={isCollapsible} defaultIsOpen={isOpen}><Sidebar.Item href="#a">Brand concept</Sidebar.Item><Sidebar.Item href="#b">Brand guidelines</Sidebar.Item></Sidebar.Section>,
          '[data-slot="sidebar-section"]',
        ],
        [<PaperSidebarSection label="Brand" icon={<Plus size={16} />} isCollapsible={isCollapsible} isOpen={isOpen} scheme={scheme} state={state} />, "Sidebar section"],
        (pair) => {
          const label = pair.real.querySelector<HTMLElement>('[data-slot="sidebar-section-label"]')!;
          const row = layer(pair.paper, "Label row") as HTMLElement;
          comparePart(report, pair.name, pair.real, pair.paper, pair);
          comparePart(report, `${pair.name} label row`, label, row, pair, isCollapsible ? undefined : ["backgroundColor"]);
          compareText(report, `${pair.name} label`, label.querySelector('[data-slot="sidebar-text"]'), layer(row, "Label"), pair);
          compareIcons(report, pair.name, { ...pair, real: label, paper: row });
          const [turn, drawnTurn] = [label, row].map((side) => {
            const svg = side.querySelectorAll("svg")[1];
            if (!svg) return "no chevron";
            const { rotate, transform } = getComputedStyle(svg);
            return String(parseFloat(rotate) || Math.round(Math.abs(Math.atan2(new DOMMatrix(transform).b, new DOMMatrix(transform).a)) * 180 / Math.PI));
          }) as [string, string];
          report.value(`${pair.name} chevron turned`, turn, drawnTurn);
          const [rows, drawn] = [pair.real.querySelectorAll('[data-slot="sidebar-item"]'), pair.paper.querySelectorAll('[layer-name="Sidebar item"]')];
          if (isOpen) rows.forEach((item, i) => comparePart(report, `${pair.name} row ${i}`, item, drawn[i], pair));
          else report.value(`${pair.name} rows`, "0", String(drawn.length));
        },
      );
    report.done(60);
  });

  test("heading", async () => {
    const report = new Report();
    await inState(scheme, "Sidebar heading", "rest", [<Sidebar.Heading>Select brand</Sidebar.Heading>, '[data-slot="sidebar-heading"]'], [<PaperSidebarHeading scheme={scheme} />, "Sidebar heading"], (pair) => {
      comparePart(report, pair.name, pair.real, pair.paper, pair);
      compareText(report, `${pair.name} label`, pair.real.querySelector('[data-slot="sidebar-text"]'), layer(pair.paper, "Label"), pair);
    });
    report.done(15);
  });

  test.each(["rest", "focus"] as const)("search, %s", async (state) => {
    const report = new Report();
    await inState(scheme, "Sidebar search", state, [<Sidebar.Search label="Search brands" />, '[data-slot="sidebar-search"]'], [<PaperSidebarSearch scheme={scheme} state={state} />, "Field"], (pair) => {
      comparePart(report, pair.name, pair.real, pair.paper, pair);
      report.rect(`${pair.name} outer`, pair.real.parentElement!, pair.paper.parentElement!, pair.real, pair.paper);
      report.styles(`${pair.name} edge`, pair.real, pair.paper, ["outlineColor", "outlineWidth", "outlineStyle"]);
      const [input, value] = [pair.real.querySelector("input")!, layer(pair.paper, "Value")!];
      const [a, b] = [input.getBoundingClientRect(), value.getBoundingClientRect()];
      report.value(`${pair.name} text start`, (a.x - pair.real.getBoundingClientRect().x).toFixed(1), (b.x - pair.paper.getBoundingClientRect().x).toFixed(1));
      report.value(`${pair.name} text width`, a.width.toFixed(1), b.width.toFixed(1));
      report.styles(`${pair.name} text`, input, value, ["fontFamily", "fontSize", "fontWeight", "letterSpacing"]);
      report.value(`${pair.name} placeholder`, getComputedStyle(input, "::placeholder").color, getComputedStyle(value).color);
      report.value(`${pair.name} placeholder text`, input.placeholder, value.textContent!);
      compareIcons(report, pair.name, pair);
    });
    report.done(25);
  });

  test.each(STATES)("profile, %s", async (state) => {
    const report = new Report();
    const avatar = <span style={{ width: 32, height: 32, background: "tan" }} />;
    for (const hasMore of [true, false])
      await inState(
        scheme,
        `Sidebar profile ${hasMore ? "" : "name only"}`,
        state,
        [<Sidebar.Profile name="Miroslava Vrbová" {...(hasMore ? { email: "miroslava@diorama.example", avatar } : {})} />, '[data-slot="sidebar-profile"]'],
        [<PaperSidebarProfile name="Miroslava Vrbová" scheme={scheme} state={state} email={hasMore ? "miroslava@diorama.example" : ""} {...(hasMore ? { avatar } : {})} />, "Row"],
        (pair) => {
          comparePart(report, pair.name, pair.real, pair.paper, pair);
          report.rect(`${pair.name} outer`, pair.real.parentElement!, pair.paper.parentElement!, pair.real, pair.paper);
          comparePart(report, `${pair.name} avatar`, pair.real.querySelector('[data-slot="sidebar-profile-avatar"]'), layer(pair.paper, "Avatar"), pair);
          compareText(report, `${pair.name} name`, pair.real.querySelector('[data-slot="sidebar-profile-name"]'), layer(pair.paper, "Name"), pair);
          compareText(report, `${pair.name} email`, pair.real.querySelector('[data-slot="sidebar-profile-email"]'), layer(pair.paper, "Email"), pair);
          compareIcons(report, pair.name, pair);
        },
      );
    report.done(60);
  });
});

describe.each(SCHEMES)("Sidebar in %s", (scheme) => {
  const compareRail = (report: Report, pair: Pair) => {
    comparePart(report, pair.name, pair.real, pair.paper, pair);
    const [texts, drawn] = [pair.real.querySelectorAll('[data-slot="sidebar-text"]'), pair.paper.querySelectorAll('[layer-name="Label"], [layer-name="Title"]')];
    report.value(`${pair.name} texts`, String(texts.length), String(drawn.length));
    texts.forEach((text, i) => compareText(report, `${pair.name} text ${i}`, text, drawn[i] ?? null, pair));
    const [rows, boxes] = [pair.real.querySelectorAll('[data-slot="sidebar-item"], [data-slot="sidebar-section-label"]'), pair.paper.querySelectorAll('[layer-name="Sidebar item"], [layer-name="Label row"]')];
    report.value(`${pair.name} rows`, String(rows.length), String(boxes.length));
    rows.forEach((row, i) => comparePart(report, `${pair.name} row ${i}`, row, boxes[i], pair));
    compareIcons(report, pair.name, pair);
  };

  test("the navigation, with its label hidden and shown", async () => {
    const report = new Report();
    for (const isLabelHidden of [true, false]) {
      const [pair] = await mount(scheme, [
        {
          name: `Sidebar ${scheme} ${isLabelHidden ? "" : "label shown"}`,
          real: (
            <Sidebar label="Primary" isLabelHidden={isLabelHidden}>
              <Sidebar.Item href="#a" isCurrent>Overview</Sidebar.Item>
              <Sidebar.Heading>Select brand</Sidebar.Heading>
              <Sidebar.Section label="Brand" isCollapsible><Sidebar.Item href="#b">Brand concept</Sidebar.Item></Sidebar.Section>
            </Sidebar>
          ),
          paper: (
            <PaperSidebar scheme={scheme} isLabelHidden={isLabelHidden}>
              {[
                <PaperSidebarItem key="1" scheme={scheme} isCurrent>Overview</PaperSidebarItem>,
                <PaperSidebarHeading key="2" scheme={scheme} />,
                <PaperSidebarSection key="3" scheme={scheme} isCollapsible>{[<PaperSidebarItem key="1" scheme={scheme} isInSection>Brand concept</PaperSidebarItem>]}</PaperSidebarSection>,
              ]}
            </PaperSidebar>
          ),
        },
      ]);
      if (isLabelHidden) compareRail(report, pair!);
      else {
        comparePart(report, pair!.name, pair!.real, pair!.paper, pair!);
        const own = pair!.paper.querySelector('[layer-name="Body"] > [layer-name="Label"]');
        comparePart(report, `${pair!.name} label`, pair!.real.querySelector('[data-slot="sidebar-label"]'), own, pair!);
        compareText(report, `${pair!.name} label`, pair!.real.querySelector('[data-slot="sidebar-label"]'), own, pair!);
      }
      await unmount();
    }
    report.done(80);
  });

  test("a layer in its place", async () => {
    const report = new Report();
    const [pair] = await mount(scheme, [
      {
        name: `Sidebar layer ${scheme}`,
        real: <Sidebar label="Primary" layer="profile"><Sidebar.Layer id="profile" title="Profile settings" backLabel="Back"><Sidebar.Item href="#a">Account</Sidebar.Item><Sidebar.Item href="#b">Sign out</Sidebar.Item></Sidebar.Layer></Sidebar>,
        paper: <PaperSidebar scheme={scheme}>{[<PaperSidebarLayer key="1" scheme={scheme} />]}</PaperSidebar>,
      },
    ]);
    compareRail(report, pair!);
    comparePart(report, `${pair!.name} back`, pair!.real.querySelector('[data-slot="sidebar-layer-back"]'), layer(pair!.paper, "Back"), pair!);
    comparePart(report, `${pair!.name} control`, pair!.real.querySelector("button"), layer(pair!.paper, "Chrome control"), pair!);
    comparePart(report, `${pair!.name} title row`, pair!.real.querySelector('[data-slot="sidebar-layer-title"]'), layer(pair!.paper, "Title row"), pair!);
    report.done(80);
  });
});

describe.each(SCHEMES)("Nav rail in %s", (scheme) => {
  test.each(STATES)("item, %s", async (state) => {
    const report = new Report();
    for (const [isCurrent, isDisabled] of [[false, false], [true, false], [false, true], [true, true]] as const)
      await inState(
        scheme,
        `Nav rail item ${isCurrent ? "current" : ""} ${isDisabled ? "disabled" : ""}`,
        state,
        [<NavRail.Item icon={<Home />} label="Home" isCurrent={isCurrent} isDisabled={isDisabled} />, '[data-slot="nav-rail-item"]'],
        [<PaperNavRailItem scheme={scheme} state={state} isCurrent={isCurrent} isDisabled={isDisabled} />, "Nav rail item"],
        (pair) => {
          comparePart(report, pair.name, pair.real, pair.paper, pair);
          compareIcons(report, pair.name, pair);
        },
      );
    report.done(70);
  });

  test("the rail", async () => {
    const report = new Report();
    const [pair] = await mount(scheme, [
      {
        name: `Nav rail ${scheme}`,
        real: <NavRail label="Primary"><NavRail.Item icon={<Home />} label="Home" isCurrent /><NavRail.Item icon={<Home />} label="Projects" /><NavRail.Item icon={<Home />} label="Reports" /></NavRail>,
        paper: <PaperNavRail scheme={scheme} />,
      },
    ]);
    comparePart(report, pair!.name, pair!.real, pair!.paper, pair!);
    const drawn = pair!.paper.querySelectorAll('[layer-name="Nav rail item"]');
    pair!.real.querySelectorAll('[data-slot="nav-rail-item"]').forEach((item, i) => comparePart(report, `${pair!.name} item ${i}`, item, drawn[i], pair!));
    compareIcons(report, pair!.name, pair!);
    report.done(70);
  });
});

const ITEMS = [{ label: "Work", href: "#work" }, { label: "Studio", href: "#studio", isCurrent: true }, { label: "Journal", href: "#journal" }];

describe.each(SCHEMES)("Site header in %s", (scheme) => {
  type Form = { affix?: "none" | "pinned" | "fade"; state?: "rest" | "affixed"; isCollapsed?: boolean; isOverMedia?: boolean; scrim?: boolean; hasCta?: boolean };
  const FORMS: Form[] = [
    {}, { affix: "none" }, { hasCta: false }, { state: "affixed" }, { affix: "fade", state: "affixed" }, { isCollapsed: true }, { isCollapsed: true, state: "affixed" },
    { isOverMedia: true }, { isOverMedia: true, scrim: false }, { isOverMedia: true, state: "affixed" }, { isOverMedia: true, isCollapsed: true },
  ];
  const frame = (ui: ReactElement) => (
    <div style={{ flexShrink: 0, position: "relative", width: 640, height: 160, overflowY: "auto", scrollbarWidth: "none" }}>
      {/* A pinned bar is affixed as soon as it touches the top, so at rest something is above it. */}
      <div style={{ height: 40 }} />
      {ui}
      <div style={{ height: 600 }} />
    </div>
  );

  test.each(FORMS)("%o", async ({ affix = "pinned", state = "rest", isCollapsed = false, isOverMedia = false, scrim = true, hasCta = true }) => {
    const report = new Report();
    const [outer] = await mount(scheme, [
      {
        name: `Site header ${scheme}`,
        real: frame(
          <SiteHeader
            brand={{ label: "Diorama" }}
            items={ITEMS}
            {...(hasCta ? { cta: { label: "Book a call", href: "#call" } } : {})}
            collapseBelow={isCollapsed ? "2000px" : "100px"}
            affix={affix === "fade" ? { fade: true } : affix === "pinned"}
            isOverMedia={isOverMedia}
            scrim={scrim}
          />,
        ),
        paper: frame(<PaperSiteHeader scheme={scheme} affix={affix} state={state} isCollapsed={isCollapsed} isOverMedia={isOverMedia} scrim={scrim} cta={hasCta ? "Book a call" : ""} />),
      },
    ]);
    if (state === "affixed") outer!.real.scrollTop = 100;
    await settle();
    const pair = { ...outer!, real: outer!.real.querySelector<HTMLElement>('[data-slot="header"]')!, paper: layer(outer!.paper, "Site header") as HTMLElement };
    const { name, real, paper } = pair;
    const shown = (slot: string) => [...real.querySelectorAll<HTMLElement>(`[data-slot="${slot}"]`)].find((part) => part.getClientRects().length > 0);
    report.value(`${name} affixed`, String(real.hasAttribute("data-affixed")), String(state === "affixed"));
    comparePart(report, name, real, paper, pair, ["backgroundColor", "borderTopLeftRadius", "boxShadow"]);
    report.value(`${name} blur`, getComputedStyle(real).backdropFilter, getComputedStyle(paper).backdropFilter);
    compareText(report, `${name} brand`, shown("site-header-brand"), layer(paper, "Brand"), pair);
    comparePart(report, `${name} nav`, shown("header-nav-list"), layer(paper, "Nav"), pair);
    const [items, drawn] = [isCollapsed ? [] : [...real.querySelectorAll('[data-slot="header-item"]')], [...paper.querySelectorAll('[layer-name="Header item"]')]];
    report.value(`${name} items`, String(items.length), String(drawn.length));
    items.forEach((item, i) => {
      comparePart(report, `${name} item ${i}`, item, drawn[i], pair);
      compareText(report, `${name} item ${i} label`, item, layer(drawn[i]!, "Label"), pair);
    });
    comparePart(report, `${name} cta`, shown("site-header-cta"), layer(paper, "Button"), pair);
    comparePart(report, `${name} menu button`, shown("site-header-menu"), layer(paper, "Menu button"), pair);
    compareText(report, `${name} menu text`, shown("site-header-menu"), layer(paper, "Menu text"), pair);
    // Code keeps both bands mounted and transparent until they are needed.
    for (const [slot, part] of [["fade", "Fade"], ["site-header-scrim", "Scrim"]] as const) {
      const band = real.querySelector(`[data-slot="${slot}"]`);
      const isShown = band !== null && getComputedStyle(band).opacity !== "0";
      const match = layer(paper, part);
      report.value(`${name} ${part}`, String(isShown), String(match !== null));
      if (!band || !isShown || !match) continue;
      report.rect(`${name} ${part}`, band, match, real, paper);
      // Code stops the scrim in pixels. Paper drops a gradient with those, so it takes shares of the height.
      const ramp = (element: Element) => getComputedStyle(element).backgroundImage.replace(/([\d.]+)px/g, (_, px: string) => `${(Number(px) / element.clientHeight) * 100}%`);
      report.value(`${name} ${part} ramp`, ramp(band), ramp(match));
    }
    report.done(isCollapsed ? 35 : 60);
  });
});

describe.each(SCHEMES)("Site header menu in %s", (scheme) => {
  // The menu opens in a portal on the page, so the page has the scheme.
  beforeEach(() => void (document.documentElement.style.colorScheme = scheme));
  afterEach(() => void (document.documentElement.style.colorScheme = ""));

  test("open, at rest and with a row hovered or focused", async () => {
    const report = new Report();
    for (const state of STATES) {
      const [outer] = await mount(scheme, [
        {
          name: `Site header menu ${scheme} ${state}`,
          real: <div><SiteHeader brand={{ label: "Diorama" }} items={ITEMS} cta={{ label: "Book a call", href: "#call" }} collapseBelow="2000px" menuFooter="studio@diorama.example" /></div>,
          paper: (
            <div style={{ flexShrink: 0, width: innerWidth, height: innerHeight }}>
              <PaperSiteHeaderMenu scheme={scheme} items={ITEMS.map(({ label, isCurrent = false }, i) => <PaperSiteHeaderMenuItem key={label} scheme={scheme} label={label} isCurrent={isCurrent} state={i === 0 ? state : "rest"} />)} />
            </div>
          ),
        },
      ]);
      await userEvent.click(outer!.real.querySelector<HTMLElement>('[data-slot="site-header-menu"]')!);
      await settle();
      const real = document.querySelector<HTMLElement>('[data-slot="sheet"]') ?? document.querySelector<HTMLElement>('[role="dialog"]')!;
      const pair = { ...outer!, real, paper: layer(outer!.paper, "Sheet") as HTMLElement };
      const { name, paper } = pair;
      const rows = [...real.querySelectorAll<HTMLElement>('[data-slot="site-header-menu-item"]')];
      if (state === "hover") await userEvent.hover(rows[0]!);
      else await userEvent.hover(real.querySelector('[data-slot="site-header-brand"]')!);
      if (state === "focus") for (let i = 0; i < 6 && document.activeElement !== rows[0]; i++) await userEvent.tab();
      comparePart(report, name, real, paper, pair);
      compareText(report, `${name} brand`, real.querySelector('[data-slot="site-header-brand"]'), layer(paper, "Brand"), pair);
      const close = [...real.querySelectorAll("button")].find((button) => button.textContent === "Close");
      if (state !== "focus") comparePart(report, `${name} close button`, close, layer(paper, "Close button"), pair, ["borderTopLeftRadius"]);
      compareText(report, `${name} close text`, close, layer(paper, "Close text"), pair);
      const drawn = [...paper.querySelectorAll('[layer-name="Site header menu item"]')];
      report.value(`${name} rows`, String(rows.length), String(drawn.length));
      rows.forEach((row, i) => {
        comparePart(report, `${name} row ${i}`, row, drawn[i], pair);
        compareText(report, `${name} row ${i} label`, row, layer(drawn[i]!, "Label"), pair);
      });
      const cta = [...real.querySelectorAll("a")].find((link) => link.textContent === "Book a call");
      comparePart(report, `${name} cta`, cta, layer(paper, "Button"), pair);
      compareText(report, `${name} footer`, [...real.querySelectorAll("div")].filter((part) => part.textContent === "studio@diorama.example").at(-1), layer(paper, "Footer"), pair);
      await unmount();
    }
    report.done(200);
  });
});
