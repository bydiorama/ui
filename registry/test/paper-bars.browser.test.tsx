/**
 * Do the Paper components that run along the edge of a page look like the
 * components? (ADR 0034) The same check as `paper.browser.test.tsx`.
 */
import { beforeAll, describe, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { act, type ReactElement } from "react";
import { ChevronDown, Menu, Plus } from "griddy-icons";

import { chromeControl } from "@/lib/chrome-control";
import { Header } from "@/ui/header/header.tsx";

import PaperChromeControl from "../ui/header/chrome-control.paper.tsx";
import PaperHeaderItem from "../ui/header/header-item.paper.tsx";
import PaperHeader from "../ui/header/header.paper.tsx";
import { BOX, compareIcons, comparePart, compareText, layer, mount, Report, SCHEMES, unmount, type Case } from "./paper-harness.tsx";

beforeAll(() => page.viewport(1280, 900));

describe.each(SCHEMES)("Chrome control in %s", (scheme) => {
  test.each(["rest", "hover", "pressed", "focus"] as const)("%s, on and off", async (state) => {
    const report = new Report();
    for (const disabled of state === "rest" ? [false, true] : [false]) {
      const [pair] = await mount(scheme, [
        {
          name: `Chrome control ${scheme} ${state} ${disabled ? "disabled" : ""}`,
          real: <button type="button" aria-label="Menu" disabled={disabled} className={chromeControl()}><Menu /></button>,
          paper: <PaperChromeControl scheme={scheme} state={state} disabled={disabled} />,
        },
      ]);
      if (state === "hover") await userEvent.hover(pair!.real);
      if (state === "focus") await userEvent.tab();
      const compare = () => {
        comparePart(report, pair!.name, pair!.real, pair!.paper, pair!);
        compareIcons(report, pair!.name, pair!);
      };
      if (state === "pressed") {
        // `userEvent` cannot hold a pointer, so read while the click's delay does.
        pair!.real.addEventListener("pointerdown", () => requestAnimationFrame(() => pair!.real.matches(":active") && compare()), { once: true });
        await userEvent.click(pair!.real, { delay: 250 });
      } else compare();
      await userEvent.unhover(document.body);
      await unmount();
    }
    report.done(15);
  });
});

describe.each(SCHEMES)("Header item in %s", (scheme) => {
  const one = (variant: "default" | "quiet", isCurrent: boolean, state: "rest" | "hover" | "focus", withIcons = false): Case => ({
    name: `Header item ${scheme} ${variant} ${isCurrent ? "current" : ""} ${state} ${withIcons ? "icons" : ""}`,
    real: <Header.Item variant={variant} isCurrent={isCurrent} {...(withIcons ? { icon: <Plus />, trailing: <ChevronDown /> } : {})}>Projects</Header.Item>,
    paper: <PaperHeaderItem scheme={scheme} variant={variant} isCurrent={isCurrent} state={state} {...(withIcons ? { icon: <Plus size={16} />, trailing: <ChevronDown size={16} /> } : {})}>Projects</PaperHeaderItem>,
  });

  test.each(["rest", "hover", "focus"] as const)("%s", async (state) => {
    const report = new Report();
    for (const variant of ["default", "quiet"] as const)
      for (const isCurrent of [false, true]) {
        const [pair] = await mount(scheme, [one(variant, isCurrent, state, !isCurrent)]);
        if (state === "hover") await userEvent.hover(pair!.real);
        if (state === "focus") await userEvent.tab();
        comparePart(report, pair!.name, pair!.real, pair!.paper, pair!);
        compareText(report, `${pair!.name} label`, pair!.real, layer(pair!.paper, "Label"), pair!);
        compareIcons(report, pair!.name, pair!);
        await userEvent.unhover(document.body);
        await unmount();
      }
    report.done(80);
  });
});

describe.each(SCHEMES)("Header in %s", (scheme) => {
  const frame = (ui: ReactElement) => (
    <div style={{ flexShrink: 0, position: "relative", width: 640, height: 160, overflowY: "auto", scrollbarWidth: "none" }}>
      {/* A pinned bar is affixed as soon as it touches the top, so at rest something is above it. */}
      <div style={{ height: 40 }} />
      {ui}
      <div style={{ height: 600 }} />
    </div>
  );
  const FORMS: { affix: "none" | "pinned" | "fade"; state: "rest" | "affixed"; hasNav?: boolean }[] = [
    { affix: "none", state: "rest" }, { affix: "none", state: "rest", hasNav: false }, { affix: "pinned", state: "rest" },
    { affix: "pinned", state: "affixed" }, { affix: "fade", state: "rest" }, { affix: "fade", state: "affixed" },
  ];

  test("resting, pinned over the page, and the fade", async () => {
    const report = new Report();
    for (const { affix, state, hasNav = true } of FORMS) {
      const [outer] = await mount(scheme, [
        {
          name: `Header ${scheme} ${affix} ${state} ${hasNav ? "" : "without nav"}`,
          real: frame(
            <Header affix={affix === "fade" ? { fade: true } : affix === "pinned"}>
              <Header.Start><Header.MenuButton label="Home" /><Header.MenuButton label="Back" /></Header.Start>
              <Header.Spacer />
              {hasNav && <Header.Nav label="Primary"><Header.Item isCurrent>Overview</Header.Item><Header.Item>Projects</Header.Item></Header.Nav>}
              {hasNav && <Header.Spacer />}
              <Header.End><Header.MenuButton label="Menu" /></Header.End>
            </Header>,
          ),
          paper: frame(
            <PaperHeader
              scheme={scheme}
              affix={affix}
              state={state}
              start={[<PaperChromeControl key="a" scheme={scheme} />, <PaperChromeControl key="b" scheme={scheme} />]}
              end={[<PaperChromeControl key="a" scheme={scheme} />]}
            >
              {hasNav ? [<PaperHeaderItem key="a" scheme={scheme} isCurrent>Overview</PaperHeaderItem>, <PaperHeaderItem key="b" scheme={scheme}>Projects</PaperHeaderItem>] : []}
            </PaperHeader>,
          ),
        },
      ]);
      if (state === "affixed") outer!.real.scrollTop = 100;
      await act(async () => new Promise((done) => setTimeout(done, 100)));
      const pair = { ...outer!, real: outer!.real.querySelector<HTMLElement>('[data-slot="header"]')!, paper: layer(outer!.paper, "Header") as HTMLElement };
      const { name, real, paper } = pair;
      report.value(`${name} affixed`, String(real.hasAttribute("data-affixed")), String(state === "affixed"));
      comparePart(report, name, real, paper, pair);
      report.value(`${name} blur`, getComputedStyle(real).backdropFilter, getComputedStyle(paper).backdropFilter);
      comparePart(report, `${name} start`, real.querySelector('[data-slot="header-start"]'), layer(paper, "Start"), pair);
      comparePart(report, `${name} end`, real.querySelector('[data-slot="header-end"]'), layer(paper, "End"), pair);
      if (hasNav) comparePart(report, `${name} nav`, real.querySelector('[data-slot="header-nav-list"]'), layer(paper, "Nav"), pair);
      const [controls, drawn] = [[...real.querySelectorAll("button")], [...paper.querySelectorAll('[layer-name="Chrome control"], [layer-name="Header item"]')]];
      report.value(`${name} controls`, String(controls.length), String(drawn.length));
      controls.forEach((control, i) => drawn[i] && comparePart(report, `${name} control ${i}`, control, drawn[i], pair, BOX));
      // Code keeps the band mounted and transparent until the bar is affixed.
      const band = real.querySelector('[data-slot="fade"]');
      const isShown = band !== null && getComputedStyle(band).opacity !== "0";
      const drawnBand = layer(paper, "Fade");
      report.value(`${name} fade`, String(isShown), String(drawnBand !== null));
      if (band && isShown && drawnBand) {
        report.rect(`${name} fade`, band, drawnBand, real, paper);
        report.value(`${name} fade ramp`, getComputedStyle(band).backgroundImage, getComputedStyle(drawnBand).backgroundImage);
      }
      await unmount();
    }
    report.done(FORMS.length * 50);
  });
});
