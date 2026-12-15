/**
 * Do the Paper components that hold other content look like the components?
 * (ADR 0034) The same check as `paper.browser.test.tsx`. Code splits these into
 * parts and Paper draws each as one component, so what is compared is the whole
 * panel with its title, its content and its buttons in place.
 */
import { beforeAll, describe, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import type { ReactElement } from "react";
import { Plus } from "griddy-icons";

import { Accordion } from "@/ui/accordion/accordion.tsx";
import { Button } from "@/ui/button/button.tsx";
import { Card } from "@/ui/card/card.tsx";
import { Modal } from "@/ui/modal/modal.tsx";
import { Popover } from "@/ui/popover/popover.tsx";

import PaperAccordionItem from "../ui/accordion/accordion-item.paper.tsx";
import PaperAccordion from "../ui/accordion/accordion.paper.tsx";
import PaperButton from "../ui/button/button.paper.tsx";
import PaperCard from "../ui/card/card.paper.tsx";
import PaperModal from "../ui/modal/modal.paper.tsx";
import PaperPopoverList from "../ui/popover/popover-list.paper.tsx";
import PaperPopoverRow from "../ui/popover/popover-row.paper.tsx";
import PaperPopover from "../ui/popover/popover.paper.tsx";
import { compareIcons, comparePart, compareText, eachPanel, Inside, layer, mount, OUTLINE, Report, SCHEMES, unmount, type Case, type Pair } from "./paper-harness.tsx";

// A panel is never wider than the window, and Paper has no window.
beforeAll(() => page.viewport(1280, 900));

const LONG = "A title long enough to run past the end of a panel this narrow, and then some.";
/** Content of a known size, the same on both sides. */
const block = (key: string, height = 40) => <div key={key} data-block="" style={{ height, flexShrink: 0 }} />;

/** A half is 320px wide, and a panel in Paper is as wide as it is. */
const wide = (ui: ReactElement) => <div style={{ flexShrink: 0 }}>{ui}</div>;

type Scheme = (typeof SCHEMES)[number];
const buttons = (secondary: string, primary: string) => [<Button key="a" variant="secondary">{secondary}</Button>, <Button key="b">{primary}</Button>];
const drawnButtons = (scheme: Scheme, secondary: string, primary: string) => [
  <PaperButton key="a" variant="secondary" scheme={scheme}>{secondary}</PaperButton>,
  <PaperButton key="b" scheme={scheme}>{primary}</PaperButton>,
];

/** The content and the buttons, in order: what a wrong gap or inset moves. */
function compareContent(report: Report, { name, real, paper }: Pair) {
  for (const [what, inCode, inPaper] of [["block", "[data-block]", "[data-block]"], ["button", '[data-slot="button"], [data-slot="card-trigger"]', '[layer-name="Button"]']] as const) {
    const [parts, drawn] = [[...real.querySelectorAll(inCode)], [...paper.querySelectorAll(inPaper)]];
    report.value(`${name} ${what}s`, String(parts.length), String(drawn.length));
    parts.forEach((part, i) => drawn[i] && report.rect(`${name} ${what} ${i}`, part, drawn[i], real, paper));
  }
}

/** Which way a chevron points: a turn moves its ink inside the same box. */
function compareTurn(report: Report, at: string, shown: Element | null, match: Element | null, { real, paper }: Pair) {
  report.value(`${at} drawn`, String(Boolean(shown)), String(Boolean(match)));
  if (shown && match) report.rect(`${at} ink`, shown.querySelector("path")!, match.querySelector("path")!, real, paper);
}

// ── Accordion ───────────────────────────────────────────────────────────────

describe.each(SCHEMES)("Accordion in %s", (scheme) => {
  const compareAccordion = (report: Report, pair: Pair) => {
    const { name, real, paper } = pair;
    report.rect(name, real, paper, real, paper);
    const [items, drawn] = [[...real.querySelectorAll('[data-slot="accordion-item"]')], [...paper.querySelectorAll('[layer-name="Accordion item"]')]];
    report.value(`${name} items`, String(items.length), String(drawn.length));
    items.forEach((item, i) => {
      const at = `${name} item ${i}`;
      const match = drawn[i]!;
      comparePart(report, at, item, match, pair);
      comparePart(report, `${at} trigger`, item.querySelector('[data-slot="accordion-trigger"]'), layer(match, "Trigger"), pair);
      compareText(report, `${at} title`, item.querySelector('[data-slot="accordion-label"]'), layer(match, "Title"), pair);
      comparePart(report, `${at} panel`, item.querySelector('[data-slot="accordion-panel-inner"]'), layer(match, "Panel content"), pair);
      compareIcons(report, at, { name: at, real: item as HTMLElement, paper: match as HTMLElement });
      compareTurn(report, `${at} chevron`, item.querySelector('[data-slot="accordion-indicator"]'), layer(match, "Chevron"), pair);
    });
    compareContent(report, pair);
  };
  const one = (variant: "plain" | "card", state: "rest" | "hover" | "focus" = "rest"): Case => {
    const at = { scheme, variant } as const;
    return {
      name: `Accordion ${scheme} ${variant} ${state}`,
      real: (
        <Accordion variant={variant} defaultValue={["open"]}>
          <Accordion.Item value="first"><Accordion.Trigger icon={<Plus />}>Closed</Accordion.Trigger><Accordion.Panel>{block("a")}</Accordion.Panel></Accordion.Item>
          <Accordion.Item value="open"><Accordion.Trigger>{LONG}</Accordion.Trigger><Accordion.Panel>{block("a")}{block("b")}</Accordion.Panel></Accordion.Item>
          <Accordion.Item value="off" isDisabled><Accordion.Trigger icon={<Plus />}>Disabled</Accordion.Trigger><Accordion.Panel>{block("a")}</Accordion.Panel></Accordion.Item>
        </Accordion>
      ),
      paper: (
        <PaperAccordion>
          {[
            <PaperAccordionItem key="a" {...at} state={state} title="Closed" icon={<Plus size={16} />} />,
            <PaperAccordionItem key="b" {...at} title={LONG} isOpen>{[block("a"), block("b")]}</PaperAccordionItem>,
            <PaperAccordionItem key="c" {...at} title="Disabled" isDisabled icon={<Plus size={16} />} />,
          ]}
        </PaperAccordion>
      ),
    };
  };

  test("both variants: closed, open and disabled", async () => {
    const report = new Report();
    for (const pair of await mount(scheme, [one("plain"), one("card")])) compareAccordion(report, pair);
    report.done(160);
  });

  test.each(["hover", "focus"] as const)("the first item, %s", async (state) => {
    const report = new Report();
    for (const variant of ["plain", "card"] as const) {
      const [pair] = await mount(scheme, [one(variant, state)]);
      const trigger = pair!.real.querySelector<HTMLElement>('[data-slot="accordion-trigger"]')!;
      if (state === "hover") await userEvent.hover(trigger);
      else while (document.activeElement !== trigger) await userEvent.tab();
      compareAccordion(report, pair!);
      if (state === "focus") report.styles(pair!.name, trigger, layer(pair!.paper, "Trigger")!, OUTLINE);
      await userEvent.unhover(document.body);
      await unmount();
    }
    report.done(160);
  });
});

// ── Card ────────────────────────────────────────────────────────────────────

describe.each(SCHEMES)("Card in %s", (scheme) => {
  test("each surface, with each part present and absent", async () => {
    const report = new Report();
    const FORMS: { surface?: "outlined"; subtitle?: string; title?: string; actions?: boolean; footer?: boolean; collapsible?: boolean; isOpen?: boolean }[] = [
      {}, { title: "" }, { surface: "outlined", footer: true }, { title: LONG, actions: true }, { subtitle: "Changed yesterday" },
      { subtitle: "Changed yesterday", actions: true, footer: true }, { collapsible: true }, { collapsible: true, isOpen: false, actions: true, footer: true },
    ];
    const cases = FORMS.map(({ title = "Section options", subtitle, actions, footer, ...form }): Case => ({
      name: `Card ${scheme} ${JSON.stringify({ title, subtitle, actions, footer, ...form })}`,
      real: (
        <Card {...form}>
          {title && <Card.Header {...(subtitle ? { subtitle } : {})} {...(actions ? { actions: <Button variant="secondary">Edit</Button> } : {})}>{title}</Card.Header>}
          <Card.Body>{block("a")}{block("b")}</Card.Body>
          {footer && <Card.Footer>{buttons("Cancel", "Save")}</Card.Footer>}
        </Card>
      ),
      paper: (
        <PaperCard
          {...form}
          title={title}
          scheme={scheme}
          {...(subtitle ? { subtitle } : {})}
          {...(actions ? { actions: [<PaperButton key="a" variant="secondary" scheme={scheme}>Edit</PaperButton>] } : {})}
          {...(footer ? { footer: drawnButtons(scheme, "Cancel", "Save") } : {})}
        >
          {[block("a"), block("b")]}
        </PaperCard>
      ),
    }));
    for (const pair of await mount(scheme, cases)) {
      const { name, real, paper } = pair;
      comparePart(report, name, real, paper, pair);
      compareText(report, `${name} title`, real.querySelector('[data-slot="card-title"]'), layer(paper, "Title"), pair);
      compareText(report, `${name} subtitle`, real.querySelector('[data-slot="card-subtitle"]'), layer(paper, "Subtitle"), pair);
      comparePart(report, `${name} footer`, real.querySelector('[data-slot="card-footer"]'), layer(paper, "Footer"), pair);
      compareTurn(report, `${name} chevron`, real.querySelector('[data-slot="card-trigger"] svg'), layer(paper, "Chevron"), pair);
      // A closed body keeps its blocks in the page, hidden.
      if (real.querySelector('[data-slot="card-body"][hidden]')) real.querySelectorAll("[data-block]").forEach((part) => part.removeAttribute("data-block"));
      compareContent(report, pair);
    }
    report.done(cases.length * 30);
  });
});

// ── Modal ───────────────────────────────────────────────────────────────────

describe.each(SCHEMES)("Modal in %s", (scheme) => {
  test("both sizes, with each part present and absent", async () => {
    const report = new Report();
    const FORMS: { size?: "lg"; description?: string; content?: boolean; footer?: boolean }[] = [
      {}, { description: `${LONG} ${LONG}`, footer: true }, { size: "lg", description: LONG, footer: true }, { content: true, footer: true },
    ];
    const cases = FORMS.map(({ size, description, content, footer }): Case => ({
      name: `Modal ${scheme} ${JSON.stringify({ size, description: Boolean(description), content, footer })}`,
      real: (
        <Inside>
          {(container) => (
            <Modal isOpen>
              <Modal.Content container={container} {...(size ? { size } : {})}>
                <Modal.Title>Delete this section?</Modal.Title>
                {description && <Modal.Description>{description}</Modal.Description>}
                {content && block("a", 120)}
                {footer && <Modal.Footer>{buttons("Cancel", "Delete")}</Modal.Footer>}
              </Modal.Content>
            </Modal>
          )}
        </Inside>
      ),
      paper: wide(
        <PaperModal
          scheme={scheme}
          title="Delete this section?"
          {...(size ? { size } : {})}
          {...(description ? { description } : {})}
          {...(footer ? { footer: drawnButtons(scheme, "Cancel", "Delete") } : {})}
        >
          {content ? [block("a", 120)] : []}
        </PaperModal>,
      ),
    }));
    await eachPanel(scheme, "modal-content", cases, (outer) => {
      const pair = { ...outer, paper: outer.paper.firstElementChild as HTMLElement };
      comparePart(report, pair.name, pair.real, pair.paper, pair);
      compareText(report, `${pair.name} title`, pair.real.querySelector('[data-slot="modal-title"]'), layer(pair.paper, "Title"), pair);
      compareText(report, `${pair.name} description`, pair.real.querySelector('[data-slot="modal-description"]'), layer(pair.paper, "Description"), pair);
      comparePart(report, `${pair.name} footer`, pair.real.querySelector('[data-slot="modal-footer"]'), layer(pair.paper, "Footer"), pair);
      compareContent(report, pair);
    });
    report.done(cases.length * 30);
  });
});

// ── Popover ─────────────────────────────────────────────────────────────────

describe.each(SCHEMES)("Popover in %s", (scheme) => {
  const opened = (children: ReactElement | (ReactElement | false)[], variant: "content" | "list" = "content") => (
    <Inside>
      {(container) => (
        <Popover isOpen>
          <Popover.Trigger render={<Button>Open</Button>} />
          <Popover.Content container={container} variant={variant}>{children}</Popover.Content>
        </Popover>
      )}
    </Inside>
  );

  test("the content panel, with each part present and absent", async () => {
    const report = new Report();
    const FORMS: { title?: string; description?: string; content?: boolean }[] = [{ title: "Delete this section?" }, { title: "Share", description: "Anyone with the link can view it." }, { title: "Share", content: true }, { content: true }];
    const cases = FORMS.map(({ title = "", description = "", content }): Case => ({
      name: `Popover ${scheme} ${JSON.stringify({ title, description, content })}`,
      real: opened([
        title !== "" && <Popover.Title key="title">{title}</Popover.Title>,
        description !== "" && <Popover.Description key="description">{description}</Popover.Description>,
        content === true && block("a"),
      ]),
      paper: wide(<PaperPopover scheme={scheme} title={title} description={description}>{content ? [block("a")] : []}</PaperPopover>),
    }));
    await eachPanel(scheme, "popover-content", cases, (outer) => {
      const pair = { ...outer, paper: outer.paper.firstElementChild as HTMLElement };
      comparePart(report, pair.name, pair.real, pair.paper, pair);
      compareText(report, `${pair.name} title`, pair.real.querySelector('[data-slot="popover-title"]'), layer(pair.paper, "Title"), pair);
      compareText(report, `${pair.name} description`, pair.real.querySelector('[data-slot="popover-description"]'), layer(pair.paper, "Description"), pair);
      compareContent(report, pair);
    });
    report.done(cases.length * 20);
  });

  test.each(["rest", "hover", "focus"] as const)("the list panel, %s", async (state) => {
    const report = new Report();
    const icon = <Plus size={16} />;
    const at = { scheme } as const;
    const listCase: Case = {
      name: `Popover list ${scheme} ${state}`,
      real: opened(
        [
          <Popover.Search key="search" label="Search" placeholder="Find a project" />,
          <Popover.List key="list">
            <Popover.Row icon={icon} trailing={icon}>First</Popover.Row>
            <Popover.Row isHighlighted>{LONG}</Popover.Row>
            <Popover.Row isDisabled>Disabled</Popover.Row>
          </Popover.List>,
          <Popover.Footer key="footer"><Popover.Row icon={icon}>New project</Popover.Row></Popover.Footer>,
        ],
        "list",
      ),
      paper: (
        // The field has the focus when the panel opens, and gives it to the row the test tabs to.
        <PaperPopoverList {...at} placeholder="Find a project" state={state === "focus" ? "rest" : "focus"} footer={[<PaperPopoverRow key="a" {...at} icon={icon}>New project</PaperPopoverRow>]}>
          {[
            <PaperPopoverRow key="a" {...at} state={state} icon={icon} trailing={icon}>First</PaperPopoverRow>,
            <PaperPopoverRow key="b" {...at} isHighlighted>{LONG}</PaperPopoverRow>,
            <PaperPopoverRow key="c" {...at} isDisabled>Disabled</PaperPopoverRow>,
          ]}
        </PaperPopoverList>
      ),
    };
    await eachPanel(scheme, "popover-content", [listCase], async (pair) => {
      const { name, real, paper } = pair;
      const rows = [...real.querySelectorAll<HTMLElement>('[data-slot="popover-row"]')];
      const field = real.querySelector<HTMLInputElement>("input")!;
      while (document.activeElement !== field) await userEvent.tab();
      if (state === "hover") await userEvent.hover(rows[0]!);
      if (state === "focus") while (document.activeElement !== rows[0]) await userEvent.tab();
      comparePart(report, name, real, paper, pair);
      const [search, drawnSearch] = [real.querySelector('[data-slot="popover-search"]')!, layer(paper, "Search row")!];
      comparePart(report, `${name} search`, search, drawnSearch, pair);
      report.value(`${name} search line`, getComputedStyle(search).borderBottomColor, getComputedStyle(drawnSearch).borderBottomColor);
      report.value(`${name} placeholder`, getComputedStyle(field, "::placeholder").color, getComputedStyle(layer(drawnSearch, "Field")!).color);
      report.rect(`${name} search icon`, search.querySelector("svg")!, layer(drawnSearch, "Search")!, real, paper);
      comparePart(report, `${name} list`, real.querySelector('[data-slot="popover-list"]'), layer(paper, "List"), pair);
      comparePart(report, `${name} footer`, real.querySelector('[data-slot="popover-footer"]'), layer(paper, "Footer"), pair);
      const drawn = [...paper.querySelectorAll<HTMLElement>('[layer-name="Popover row"]')];
      report.value(`${name} rows`, String(rows.length), String(drawn.length));
      rows.forEach((row, i) => {
        comparePart(report, `${name} row ${i}`, row, drawn[i]!, pair);
        compareText(report, `${name} row ${i} label`, row.querySelector('[data-slot="popover-row-label"]'), layer(drawn[i]!, "Label"), pair);
        compareIcons(report, `${name} row ${i}`, { name, real: row, paper: drawn[i]! });
      });
    });
    await userEvent.unhover(document.body);
    report.done(130);
  });
});
