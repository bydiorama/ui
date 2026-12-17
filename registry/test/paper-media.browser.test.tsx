/**
 * Do the Paper components for dates and pictures look like the components?
 * (ADR 0034) The same check as `paper.browser.test.tsx`.
 */
import { beforeAll, describe, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { act, type ReactElement } from "react";

import { Badge } from "@/ui/badge/badge.tsx";
import { Calendar } from "@/ui/calendar/calendar.tsx";
import { ImageOverlay } from "@/ui/image-overlay/image-overlay.tsx";

import PaperBadge from "../ui/badge/badge.paper.tsx";
import PaperCalendarDay from "../ui/calendar/calendar-day.paper.tsx";
import PaperCalendarOption from "../ui/calendar/calendar-option.paper.tsx";
import PaperCalendar from "../ui/calendar/calendar.paper.tsx";
import PaperImageOverlay from "../ui/image-overlay/image-overlay.paper.tsx";
import { BOX, compareIcons, comparePart, compareText, layer, mount, OUTLINE, PADDING, Report, SCHEMES, unmount, type Pair } from "./paper-harness.tsx";

beforeAll(() => page.viewport(1280, 900));

const STATES = ["rest", "hover", "focus"] as const;
const RING = [...BOX, ...PADDING, "outlineStyle"] as const;
const box = (ui: ReactElement, width = 320) => <div style={{ flexShrink: 0, width }}>{ui}</div>;
/** A date as a Paper prop writes it, at noon here. */
const date = (text: string) => {
  const [year, month, day = 1] = text.split("-").map(Number) as [number, number, number?];
  return new Date(year, month - 1, day, 12);
};

/** A day or an option: its box, its ring or outline, and its words. */
function compareCell(report: Report, at: string, shown: Element, match: Element | undefined, pair: Pair, text: string) {
  comparePart(report, at, shown, match, pair, RING);
  if (!match) return;
  // A line that is not drawn still has a computed width and colour.
  if (getComputedStyle(shown).outlineStyle !== "none") report.styles(`${at} outline`, shown, match, OUTLINE);
  compareText(report, `${at} text`, shown, layer(match, text), pair);
}

describe.each(SCHEMES)("Calendar in %s", (scheme) => {
  // The month shown, the chosen date, today, the days that are off, and the first day of the week.
  const MONTHS = [
    ["2026-08", "2026-08-03", "2026-08-02", "8,9,15", 0],
    ["2026-08", "2026-08-03", "2026-08-03", "", 1],
    ["2028-02", "", "2026-08-02", "", 1],
    ["2027-02", "2027-03-01", "2027-02-28", "28", 1],
    ["2026-12", "2026-12-31", "2026-08-02", "", 0],
  ] as const;

  test.each(MONTHS)("month %s, chosen %s", async (month, value, today, off, weekStartsOn) => {
    const report = new Report();
    const days = off.split(",").map(Number);
    const [outer] = await mount(scheme, [
      {
        name: `Calendar ${month} ${scheme}`,
        real: box(<Calendar label="Choose a date" month={date(month)} value={value ? date(value) : null} today={date(today)} weekStartsOn={weekStartsOn} isDateDisabled={(day) => days.includes(day.getDate())} />),
        paper: box(<PaperCalendar scheme={scheme} month={month} value={value} today={today} weekStartsOn={weekStartsOn} isDateDisabled={off} />),
      },
    ]);
    const pair = { ...outer!, real: outer!.real.firstElementChild as HTMLElement, paper: outer!.paper.firstElementChild as HTMLElement };
    const { name, real, paper } = pair;
    comparePart(report, name, real, paper, pair);
    compareIcons(report, name, pair);
    for (const [slot, part, label] of [["calendar-weekday", "Weekday name", "weekday"], ["calendar-day", "Calendar day", "day"]] as const) {
      const [cells, drawn] = [real.querySelectorAll(`[data-slot="${slot}"]`), paper.querySelectorAll(`[layer-name="${part}"]`)];
      report.value(`${name} ${label}s`, String(cells.length), String(drawn.length));
      cells.forEach((cell, i) => (label === "day" ? compareCell(report, `${name} day ${i + 1}`, cell, drawn[i], pair, "Number") : compareText(report, `${name} weekday ${i}`, cell, drawn[i], pair)));
    }
    const [triggers, selects] = [real.querySelectorAll('[data-slot="calendar-selects"] > button'), paper.querySelectorAll('[layer-name="Select"]')];
    triggers.forEach((trigger, i) => {
      comparePart(report, `${name} select ${i}`, trigger, selects[i], pair);
      compareText(report, `${name} select ${i} name`, trigger, layer(selects[i]!, "Select name"), pair);
    });
    report.done(600);
  });

  test.each([["months", "2026-08", "2026-06-01"], ["months", "2026-01", "2026-12-01"], ["months", "2026-12", "2025-12-01"], ["years", "2026-08", "2025-08-01"], ["years", "2031-03", "2026-08-01"]] as const)("%s open on %s", async (state, month, today) => {
    const report = new Report();
    const [outer] = await mount(scheme, [
      {
        name: `Calendar ${state} ${month} ${scheme}`,
        real: box(<Calendar label="Choose a date" month={date(month)} today={date(today)} />),
        paper: box(<PaperCalendar scheme={scheme} month={month} today={today} value="" state={state} />),
      },
    ]);
    const stem = state === "months" ? "calendar-month" : "calendar-year";
    await userEvent.click(outer!.real.querySelector<HTMLElement>(`[data-slot="${stem}-trigger"]`)!);
    // The press moves focus to the chosen option, whose ring is a state of its own.
    await act(async () => (document.activeElement as HTMLElement).blur());
    await userEvent.unhover(document.body);
    // The two chevrons cross-fade.
    await Promise.all(outer!.real.getAnimations({ subtree: true }).map((one) => one.finished));
    const pair = { ...outer!, real: outer!.real.firstElementChild as HTMLElement, paper: outer!.paper.firstElementChild as HTMLElement };
    const { name, real, paper } = pair;
    comparePart(report, name, real, paper, pair);
    compareIcons(report, name, pair);
    // Code makes the room around the options with padding and a negative margin,
    // which Paper has not. What shows and where the options sit are compared.
    report.rect(`${name} list`, real.querySelector(`[data-slot="${stem}-list"]`)!, layer(paper, "View")!, real, paper);
    const [options, drawn] = [real.querySelectorAll(`[data-slot="${stem}-option"]`), paper.querySelectorAll('[layer-name="Calendar option"]')];
    report.value(`${name} options`, String(options.length), String(drawn.length));
    options.forEach((option, i) => compareCell(report, `${name} option ${i}`, option, drawn[i], pair, "Name"));
    const [triggers, selects] = [real.querySelectorAll('[data-slot="calendar-selects"] > button'), paper.querySelectorAll('[layer-name="Select name"]')];
    triggers.forEach((trigger, i) => compareText(report, `${name} select ${i}`, trigger, selects[i], pair));
    report.done(250);
  });

  test.each(STATES)("a day and an option, %s", async (state) => {
    const report = new Report();
    for (const [isSelected, isToday, isDisabled] of [[false, false, false], [true, false, false], [false, true, false], [false, false, true]] as const) {
      const [outer] = await mount(scheme, [
        {
          name: `Calendar day ${scheme} ${state} ${[isSelected && "selected", isToday && "today", isDisabled && "disabled"].filter(Boolean).join(" ")}`,
          real: box(<Calendar label="Choose a date" month={date("2026-08")} value={isSelected ? date("2026-08-01") : null} today={date(isToday ? "2026-08-01" : "2025-01-01")} isDateDisabled={() => isDisabled} />),
          paper: <div style={{ display: "flex", flexShrink: 0, width: 264 / 7 }}><PaperCalendarDay scheme={scheme} state={state} isSelected={isSelected} isToday={isToday} isDisabled={isDisabled}>1</PaperCalendarDay></div>,
        },
      ]);
      const day = outer!.real.querySelector<HTMLElement>('[data-slot="calendar-day"]')!;
      if (state === "hover") await userEvent.hover(day);
      if (state === "focus") for (let i = 0; i < 6 && document.activeElement !== day; i++) await userEvent.tab();
      const pair = { ...outer!, real: day, paper: outer!.paper.firstElementChild as HTMLElement };
      compareCell(report, pair.name, day, pair.paper, pair, "Number");
      await userEvent.unhover(document.body);
      await unmount();
      if (isDisabled) continue;

      const [open] = await mount(scheme, [
        {
          name: `Calendar option ${scheme} ${state} ${[isSelected && "selected", isToday && "current"].filter(Boolean).join(" ")}`,
          real: box(<Calendar label="Choose a date" month={date("2026-08")} today={date(isToday ? "2026-07-01" : "2025-01-01")} />),
          paper: <div style={{ display: "flex", flexShrink: 0, width: 288 }}><PaperCalendarOption scheme={scheme} state={state} isSelected={isSelected} isCurrent={isToday}>{isSelected ? "August" : "July"}</PaperCalendarOption></div>,
        },
      ]);
      const trigger = open!.real.querySelector<HTMLElement>('[data-slot="calendar-month-trigger"]')!;
      await act(async () => trigger.focus());
      await userEvent.keyboard("{Enter}");
      if (!isSelected) await userEvent.keyboard("{ArrowUp}");
      const option = open!.real.querySelectorAll<HTMLElement>('[data-slot="calendar-month-option"]')[isSelected ? 7 : 6]!;
      if (state !== "focus") await act(async () => (document.activeElement as HTMLElement).blur());
      if (state === "hover") await userEvent.hover(option);
      const optionPair = { ...open!, real: option, paper: open!.paper.firstElementChild as HTMLElement };
      compareCell(report, optionPair.name, option, optionPair.paper, optionPair, "Name");
      await userEvent.unhover(document.body);
      await unmount();
    }
    report.done(120);
  });
});

describe.each(SCHEMES)("Image overlay in %s", (scheme) => {
  const PICTURE = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="40" height="30"><rect width="40" height="30" fill="orange"/></svg>')}`;
  const LONG = "A picture whose title is far too long for the frame that it is in";

  test.each(["square", "story", "portrait", "landscape", "card", "screen"] as const)("%s", async (ratio) => {
    const report = new Report();
    const badge = [<Badge key="1" intent="success">Approved</Badge>, <PaperBadge key="1" scheme={scheme} intent="success">Approved</PaperBadge>] as const;
    const outers = await mount(
      scheme,
      [
        { name: "captioned", variant: "scrim" as const, title: "Abstract background", description: "Photo Library", hasBadge: true },
        { name: "long", variant: "scrim" as const, title: LONG, description: LONG, hasBadge: false },
        { name: "title only", variant: "scrim" as const, title: "Abstract background", description: "", hasBadge: false },
        { name: "full", variant: "full" as const, title: "", description: "", hasBadge: true },
      ].map(({ name, variant, title, description, hasBadge }) => ({
        name: `Image overlay ${ratio} ${name} ${scheme}`,
        real: box(
          <ImageOverlay src={PICTURE} alt="" ratio={ratio} variant={variant}>
            {hasBadge && badge[0]}
            {title && <ImageOverlay.Title>{title}</ImageOverlay.Title>}
            {description && <ImageOverlay.Description>{description}</ImageOverlay.Description>}
          </ImageOverlay>,
          256,
        ),
        paper: box(<PaperImageOverlay src={PICTURE} scheme={scheme} ratio={ratio} variant={variant} title={title} description={description}>{hasBadge ? [badge[1]] : []}</PaperImageOverlay>, 256),
      })),
    );
    for (const outer of outers) {
      const pair = { ...outer, real: outer.real.firstElementChild as HTMLElement, paper: outer.paper.firstElementChild as HTMLElement };
      const { name, real, paper } = pair;
      const shown = (slot: string) => real.querySelector(`[data-slot="image-overlay-${slot}"]`);
      comparePart(report, name, real, paper, pair);
      comparePart(report, `${name} picture`, shown("image"), layer(paper, "Picture"), pair, []);
      comparePart(report, `${name} veil`, shown("veil"), layer(paper, "Veil"), pair);
      report.value(`${name} blur`, getComputedStyle(shown("veil")!).backdropFilter, getComputedStyle(layer(paper, "Veil")!).backdropFilter);
      comparePart(report, `${name} fade`, shown("fade"), layer(paper, "Fade"), pair);
      comparePart(report, `${name} content`, shown("content"), layer(paper, "Content"), pair);
      compareText(report, `${name} title`, shown("title"), layer(paper, "Title"), pair);
      compareText(report, `${name} description`, shown("description"), layer(paper, "Description"), pair);
      comparePart(report, `${name} badge`, real.querySelector('[data-slot="badge"]'), layer(paper, "Badge"), pair);
    }
    report.done(200);
  });
});
