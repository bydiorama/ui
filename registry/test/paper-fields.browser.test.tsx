/**
 * Do the Paper components for fields and sortable cards look like the
 * components? (ADR 0034) The same check as `paper.browser.test.tsx`.
 */
import { beforeAll, describe, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { act, type ReactElement } from "react";

import { Badge } from "@/ui/badge/badge.tsx";
import { Button } from "@/ui/button/button.tsx";
import { CardSorting } from "@/ui/card-sorting/card-sorting.tsx";
import { DatePicker } from "@/ui/date-picker/date-picker.tsx";
import { ImageUpload } from "@/ui/image-upload/image-upload.tsx";
import { Multiselect } from "@/ui/multiselect/multiselect.tsx";
import { Switch } from "@/ui/switch/switch.tsx";

import PaperBadge from "../ui/badge/badge.paper.tsx";
import PaperButton from "../ui/button/button.paper.tsx";
import PaperCardSortingItem from "../ui/card-sorting/card-sorting-item.paper.tsx";
import PaperCardSorting from "../ui/card-sorting/card-sorting.paper.tsx";
import PaperDatePicker from "../ui/date-picker/date-picker.paper.tsx";
import PaperImageUploadAdd from "../ui/image-upload/image-upload-add.paper.tsx";
import PaperImageUploadFile from "../ui/image-upload/image-upload-file.paper.tsx";
import PaperImageUploadGrid from "../ui/image-upload/image-upload-grid.paper.tsx";
import PaperImageUpload from "../ui/image-upload/image-upload.paper.tsx";
import PaperMultiselectOption from "../ui/multiselect/multiselect-option.paper.tsx";
import PaperMultiselect from "../ui/multiselect/multiselect.paper.tsx";
import PaperSwitch from "../ui/switch/switch.paper.tsx";
import { BOX, compareIcons, comparePart, compareText, Inside, layer, mount, OUTLINE, PADDING, Report, SCHEMES, unmount, type Pair } from "./paper-harness.tsx";

beforeAll(() => page.viewport(1280, 900));

type Scheme = (typeof SCHEMES)[number];
const box = (ui: ReactElement, width = 300) => <div style={{ flexShrink: 0, width }}>{ui}</div>;
const settle = () => act(async () => new Promise((done) => setTimeout(done, 60)));
const inner = (pair: Pair): Pair => ({ ...pair, real: pair.real.firstElementChild as HTMLElement, paper: pair.paper.firstElementChild as HTMLElement });

/** Mounts one pair, puts the code's side in a state, compares, and clears the page. */
async function one(scheme: Scheme, name: string, real: ReactElement, paper: ReactElement, act_: (pair: Pair) => Promise<void> | void, compare: (pair: Pair) => void, width?: number) {
  const [outer] = await mount(scheme, [{ name: `${name} ${scheme}`, real: box(real, width), paper: box(paper, width) }]);
  await act_(outer!);
  compare(inner(outer!));
  await userEvent.unhover(document.body);
  await unmount();
}
const slotted = (root: Element, slot: string) => root.querySelector<HTMLElement>(`[data-slot="${slot}"]`);
const focusOn = async (target: HTMLElement) => {
  for (let i = 0; i < 12 && document.activeElement !== target; i++) await userEvent.tab();
};

const PANEL = '[data-slot$="-panel"], [layer-name="Panel"]';
/** An open panel against itself, and how far under the field it starts: Base UI puts it on a whole pixel. */
function comparePanel(report: Report, { name, paper }: Pair, trigger: Element, shown: HTMLElement): Pair {
  const match = layer(paper, "Panel") as HTMLElement;
  const gap = (panel: Element, field: Element) => String(Math.round(panel.getBoundingClientRect().top - field.getBoundingClientRect().bottom));
  report.value(`${name} panel gap`, gap(shown, trigger), gap(match, layer(paper, "Trigger")!));
  return { name: `${name} panel`, real: shown, paper: match };
}

describe.each(SCHEMES)("Card sorting in %s", (scheme) => {
  test.each(["rest", "hover", "focus", "lifted", "dragging"] as const)("a row, %s", async (state) => {
    const report = new Report();
    const row = (label: string) => (
      <CardSorting.Item key={label} id={label} label={label}>
        <span className="flex min-w-0 flex-col items-start gap-xs">
          <span data-slot="title" className="max-w-full truncate text-body-lg font-body">{label}</span>
          <Badge>Team only</Badge>
        </span>
        <Switch isChecked isLabelHidden>Publish</Switch>
      </CardSorting.Item>
    );
    const names = ["Brand guidelines", "A brand guideline whose name is far too long for a row this narrow"];
    await one(
      scheme,
      `Card sorting ${state}`,
      <div><CardSorting label="Brand assets">{names.map(row)}</CardSorting></div>,
      <PaperCardSorting>
        {names.map((label, i) => (
          <PaperCardSortingItem key={label} label={label} scheme={scheme} state={i === 0 ? state : "rest"} trailing={[<PaperSwitch key="s" scheme={scheme} isChecked isLabelHidden>Publish</PaperSwitch>]}>
            {[<PaperBadge key="b" scheme={scheme}>Team only</PaperBadge>]}
          </PaperCardSortingItem>
        ))}
      </PaperCardSorting>,
      async ({ real }) => {
        const grip = slotted(real, "card-sorting-handle")!;
        if (state === "hover") await userEvent.hover(grip);
        if (state === "focus") await focusOn(grip);
        if (state === "lifted") await act(async () => grip.click());
        if (state === "dragging") await act(async () => grip.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, pointerId: 1, clientX: 10, clientY: 10 })));
      },
      (outer) => {
        const pair = { ...outer, real: slotted(outer.real, "card-sorting")! };
        report.rect(`${pair.name} list`, pair.real, pair.paper, pair.real, pair.paper);
        const [rows, drawn] = [pair.real.querySelectorAll('[data-slot="card-sorting-item"]'), pair.paper.querySelectorAll('[layer-name="Card sorting item"]')];
        rows.forEach((shown, i) => {
          const at = `${pair.name} row ${i + 1}`;
          const match = drawn[i]!;
          comparePart(report, at, shown, match, pair, [...BOX, ...PADDING, "outlineStyle"]);
          if (getComputedStyle(shown).outlineStyle !== "none") report.styles(`${at} outline`, shown, match, OUTLINE);
          comparePart(report, `${at} grip`, slotted(shown, "card-sorting-handle"), layer(match, "Grip"), pair);
          if (i === 0 && state === "focus") report.styles(`${at} grip ring`, slotted(shown, "card-sorting-handle")!, layer(match, "Grip")!, OUTLINE);
          compareText(report, `${at} title`, slotted(shown, "title"), layer(match, "Title"), pair);
          comparePart(report, `${at} badge`, slotted(shown, "badge"), layer(match, "Badge"), pair);
          comparePart(report, `${at} switch`, slotted(shown, "switch"), layer(match, "Switch"), pair, []);
        });
        compareIcons(report, pair.name, pair);
      },
    );
    report.done(60);
  });
});

describe.each(SCHEMES)("Multiselect in %s", (scheme) => {
  const NAMES = ["Brand concept", "Brand development", "Brand guidelines", "Brand strategy"];
  const items = NAMES.map((label) => ({ value: label, label }));

  /** Opening puts the highlight on the chosen option. Rest is an option without it. */
  async function unlight(real: HTMLElement) {
    real.querySelectorAll('[data-slot="multiselect-option"]').forEach((option) => option.removeAttribute("data-highlighted"));
    await settle();
  }

  function compareField(report: Report, pair: Pair) {
    const { name, real, paper } = pair;
    comparePart(report, name, real, paper, pair);
    compareText(report, `${name} label`, real.querySelector('[data-slot="multiselect-label"]:not(.sr-only)'), layer(paper, "Label")?.closest('[layer-name="Multiselect"] > [layer-name="Label"]'), pair);
    comparePart(report, `${name} trigger`, slotted(real, "multiselect-trigger"), layer(paper, "Trigger"), pair);
    const [value, drawn] = [slotted(real, "multiselect-value")!, layer(paper, "Value")!];
    report.rect(`${name} value`, value, drawn, real, paper);
    report.value(`${name} value text`, value.textContent!, drawn.textContent!);
    report.styles(`${name} value`, value.querySelector(".text-ink-placeholder") ?? value, drawn, ["color", "fontFamily", "fontSize", "fontWeight", "letterSpacing", "lineHeight"]);
    const [chips, badges] = [real.querySelectorAll('[data-slot="badge"]'), paper.querySelectorAll('[layer-name="Badge"]')];
    report.value(`${name} chips`, String(chips.length), String(badges.length));
    chips.forEach((chip, i) => comparePart(report, `${name} chip ${i}`, chip, badges[i], pair));
    compareIcons(report, name, pair, PANEL);
  }

  test.each(["lg", "md", "sm"] as const)("the field at %s", async (size) => {
    const report = new Report();
    for (const state of ["rest", "hover", "focus"] as const)
      for (const isDisabled of [false, true])
        for (const value of [[], ["Brand strategy"], NAMES.slice(0, 3)])
          await one(
            scheme,
            `Multiselect ${size} ${state}${isDisabled ? " disabled" : ""} ${value.length}`,
            <Multiselect label="Services" size={size} items={items} defaultValue={value} isDisabled={isDisabled} isLabelHidden={value.length === 3} />,
            <PaperMultiselect scheme={scheme} size={size} state={state} value={value.join(", ")} isDisabled={isDisabled} isLabelHidden={value.length === 3} />,
            async ({ real }) => {
              const trigger = slotted(real, "multiselect-trigger")!;
              if (state === "hover") await userEvent.hover(trigger);
              if (state === "focus" && !isDisabled) await focusOn(trigger);
            },
            (pair) => compareField(report, pair),
          );
    report.done(500);
  });

  test("open", async () => {
    const report = new Report();
    for (const value of [[], ["Brand strategy"]])
      await one(
        scheme,
        `Multiselect open ${value.length}`,
        <Multiselect label="Services" items={items} defaultValue={value} />,
        <PaperMultiselect scheme={scheme} state="open" value={value.join(", ")} />,
        async ({ real }) => {
          await act(async () => slotted(real, "multiselect-trigger")!.click());
          await settle();
          await userEvent.unhover(document.body);
          await unlight(real);
        },
        (pair) => {
          const { name, real, paper } = pair;
          compareField(report, pair);
          const panel = comparePanel(report, pair, slotted(real, "multiselect-trigger")!, slotted(real, "multiselect-panel")!);
          comparePart(report, panel.name, panel.real, panel.paper, panel);
          compareIcons(report, panel.name, panel);
          const input = real.querySelector<HTMLInputElement>('[data-slot="multiselect-search"]')!;
          const drawn = layer(paper, "Search placeholder")!;
          comparePart(report, `${name} search`, input.parentElement, layer(paper, "Search"), panel);
          report.value(`${name} placeholder`, getComputedStyle(input, "::placeholder").color, getComputedStyle(drawn).color);
          report.styles(`${name} placeholder`, input, drawn, ["fontFamily", "fontSize", "fontWeight", "letterSpacing"]);
          report.value(`${name} placeholder text`, input.placeholder, drawn.textContent!);
          const [options, rows] = [real.querySelectorAll('[data-slot="multiselect-option"]'), paper.querySelectorAll('[layer-name="Multiselect option"]')];
          report.value(`${name} options`, String(options.length), String(rows.length));
          options.forEach((option, i) => {
            comparePart(report, `${name} option ${i}`, option, rows[i], panel);
            compareText(report, `${name} option ${i} label`, option.lastElementChild, layer(rows[i]!, "Label"), panel);
          });
        },
      );
    report.done(150);
  });

  test.each(["rest", "hover"] as const)("an option, %s", async (state) => {
    const report = new Report();
    for (const isSelected of [false, true])
      for (const isDisabled of [false, true])
        await one(
          scheme,
          `Multiselect option ${state}${isSelected ? " selected" : ""}${isDisabled ? " disabled" : ""}`,
          <Multiselect label="Services" items={[{ value: "a", label: "Brand strategy", isDisabled }]} defaultValue={isSelected ? ["a"] : []} />,
          <div style={{ width: 290 }}><PaperMultiselectOption scheme={scheme} state={state} isSelected={isSelected} isDisabled={isDisabled} /></div>,
          async ({ real }) => {
            await act(async () => slotted(real, "multiselect-trigger")!.click());
            await settle();
            await userEvent.unhover(document.body);
            if (state === "rest") await unlight(real);
            if (state === "hover") await userEvent.hover(slotted(real, "multiselect-option")!);
            await settle();
          },
          ({ name, real, paper }) => {
            const pair = { name, real: slotted(real, "multiselect-option")!, paper: layer(paper, "Multiselect option") as HTMLElement };
            comparePart(report, name, pair.real, pair.paper, pair);
            comparePart(report, `${name} box`, slotted(pair.real, "multiselect-option-box"), layer(pair.paper, "Box"), pair);
            compareText(report, `${name} label`, pair.real.lastElementChild, layer(pair.paper, "Label"), pair);
            compareIcons(report, name, pair);
          },
        );
    report.done(60);
  });
});

describe.each(SCHEMES)("Date picker in %s", (scheme) => {
  const date = (day: number) => new Date(2026, 7, day, 12);

  function compareField(report: Report, pair: Pair) {
    const { name, real, paper } = pair;
    // In code the chevron sits about 3px high, on the text's baseline. Paper centres it, so centre it here too.
    slotted(real, "date-picker-icon")!.style.display = "flex";
    comparePart(report, name, real, paper, pair);
    compareText(report, `${name} label`, real.querySelector('[data-slot="date-picker-label"]:not(.sr-only)'), layer(paper, "Label"), pair);
    comparePart(report, `${name} trigger`, slotted(real, "date-picker-trigger"), layer(paper, "Trigger"), pair);
    const value = slotted(real, "date-picker-value")!;
    compareText(report, `${name} value`, value.firstElementChild ?? value, layer(paper, "Value"), pair);
    for (const [slot, part] of [["error", "Error"], ["helper", "Helper"]] as const) {
      const [shown, match] = [slotted(real, `date-picker-${slot}`), layer(paper, part)];
      comparePart(report, `${name} ${slot}`, shown, match, pair);
      compareText(report, `${name} ${slot} text`, shown, match, pair);
    }
  }

  test.each(["rest", "hover", "focus"] as const)("the field, %s", async (state) => {
    const report = new Report();
    const FIELDS = [
      { value: "2026-08-03" },
      { value: "", helperText: "Working days only" },
      { value: "2026-08-03", errorText: "Choose a later date", helperText: "Working days only" },
      { value: "", isInvalid: true, isLabelHidden: true },
      { value: "2026-08-03", isDisabled: true },
      { value: "", isDisabled: true },
    ];
    for (const [i, { value, ...field }] of FIELDS.entries())
      await one(
        scheme,
        `Date picker ${state} ${i}`,
        <DatePicker label="Deadline" defaultValue={value ? date(3) : null} {...field} />,
        <PaperDatePicker scheme={scheme} state={state} value={value} {...field} />,
        async ({ real }) => {
          const trigger = slotted(real, "date-picker-trigger")!;
          if (state === "hover") await userEvent.hover(trigger);
          if (state === "focus" && !field.isDisabled) await focusOn(trigger);
        },
        (pair) => {
          compareField(report, pair);
          compareIcons(report, pair.name, pair);
        },
      );
    report.done(200);
  });

  test.each(["rest", "months", "years"] as const)("open on %s", async (state) => {
    const report = new Report();
    await one(
      scheme,
      `Date picker open ${state}`,
      <div style={{ display: "flex" }}><Inside>{(container) => <DatePicker label="Deadline" defaultValue={date(3)} today={date(2)} defaultIsOpen container={container} />}</Inside></div>,
      <PaperDatePicker scheme={scheme} isOpen state={state} />,
      async ({ real }) => {
        for (let i = 0; i < 20 && !slotted(real, "calendar"); i++) await settle();
        if (state !== "rest") await act(async () => slotted(real, `calendar-${state === "months" ? "month" : "year"}-trigger`)!.click());
        await act(async () => (document.activeElement as HTMLElement).blur());
        await settle();
        await Promise.all(real.getAnimations({ subtree: true }).map((one_) => one_.finished));
      },
      (outer) => {
        const pair = { ...outer, real: slotted(outer.real, "date-picker")! };
        compareField(report, pair);
        compareIcons(report, pair.name, pair, PANEL);
        // Its left edge is not compared: in this narrow page Base UI moves it to the field's end.
        const panel = comparePanel(report, pair, slotted(pair.real, "date-picker-trigger")!, slotted(outer.real, "date-picker-panel")!);
        comparePart(report, `${panel.name} calendar`, slotted(panel.real, "calendar"), layer(panel.paper, "Calendar"), panel);
        compareIcons(report, panel.name, panel);
      },
      360,
    );
    report.done(60);
  });
});

describe.each(SCHEMES)("Image upload in %s", (scheme) => {
  const PICTURE = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="40" height="30"><rect width="40" height="30" fill="orange"/></svg>')}`;
  const picture = <img key="p" data-slot="picture" layer-name="Picture" src={PICTURE} alt="" style={{ display: "block", width: "100%", height: 150 }} />;

  test.each(["rest", "focus", "dragging"] as const)("the field, %s", async (state) => {
    const report = new Report();
    const FIELDS = [
      { helperText: "PNG or JPG" },
      { helperText: "", isLabelHidden: true, isDisabled: true },
      { helperText: "", status: "busy" as const, busyText: "Uploading the image" },
      { helperText: "hero-cover.jpg", status: "attached" as const, preview: true, actions: true },
      { helperText: "PNG or JPG", errorText: "hero-cover.jpg is 14 MB", errorDetail: "The limit is 10 MB. Try a smaller file.", actions: true },
      { helperText: "", status: "busy" as const, errorText: "hero-cover.jpg is 14 MB" },
    ];
    for (const [i, { preview, actions, ...field }] of FIELDS.entries()) {
      if (state === "focus" && i > 0) continue;
      await one(
        scheme,
        `Image upload ${state} ${i}`,
        <ImageUpload label="Cover image" {...field} preview={preview && picture} actions={actions && <Button variant="outline" size="sm">Replace</Button>} />,
        <PaperImageUpload
          scheme={scheme}
          state={state}
          {...field}
          {...(preview ? { preview: [picture] } : {})}
          {...(actions ? { actions: [<PaperButton key="b" scheme={scheme} variant="outline" size="sm">Replace</PaperButton>] } : {})}
        />,
        async ({ real }) => {
          if (state === "focus") await focusOn(slotted(real, "image-upload-browse")!);
          if (state === "dragging") await act(async () => slotted(real, "image-upload-dropzone")!.dispatchEvent(new DragEvent("dragover", { bubbles: true, cancelable: true })));
        },
        (pair) => {
          const { name, real, paper } = pair;
          comparePart(report, name, real, paper, pair);
          compareText(report, `${name} label`, real.querySelector('[data-slot="image-upload-label"]:not(.sr-only)'), layer(paper, "Label")?.closest('[layer-name="Image upload"] > [layer-name="Label"]'), pair);
          comparePart(report, `${name} dropzone`, slotted(real, "image-upload-dropzone"), layer(paper, "Dropzone"), pair);
          comparePart(report, `${name} well`, slotted(real, "image-upload-well"), layer(paper, "Well"), pair);
          comparePart(report, `${name} preview`, slotted(real, "image-upload-preview"), layer(paper, "Preview"), pair);
          comparePart(report, `${name} spinner`, slotted(real, "image-upload-spinner"), layer(paper, "Spinner"), pair, []);
          for (const [slot, part] of [["prompt", "Prompt text"], ["browse", "Browse"], ["busy", "Busy text"], ["error", "Error"], ["error-detail", "Error detail"], ["helper", "Helper"]] as const)
            compareText(report, `${name} ${slot}`, slotted(real, `image-upload-${slot}`), layer(paper, part), pair);
          const [browse, drawn] = [slotted(real, "image-upload-browse"), layer(paper, "Browse")];
          if (browse) {
            comparePart(report, `${name} browse`, browse, drawn, pair);
            report.value(`${name} underline`, getComputedStyle(browse).textDecorationLine, getComputedStyle(drawn!).textDecorationLine);
          }
          comparePart(report, `${name} button`, slotted(real, "button"), layer(paper, "Button"), pair);
          compareIcons(report, name, pair);
        },
      );
    }
    report.done(state === "focus" ? 40 : 200);
  });

  test.each(["rest", "hover", "focus"] as const)("a file and the add tile, %s", async (state) => {
    const report = new Report();
    const FILES = [
      { name: "hero-cover.jpg", detail: "1.4 MB of 2.2 MB", value: 62, canCancel: true },
      { name: "a-very-long-attachment-name-that-has-to-truncate.jpg", detail: "2.2 MB · uploaded", value: -1, canCancel: true },
      { name: "no-cancel.jpg", detail: "", value: 20.4, canCancel: false },
    ];
    const reach = async (target: HTMLElement | null) => {
      if (!target) return;
      if (state === "hover") await userEvent.hover(target);
      if (state === "focus") await focusOn(target);
    };
    for (const { name: file, detail, value, canCancel } of FILES)
      await one(
        scheme,
        `Image upload file ${state} ${value}`,
        <ImageUpload.File name={file} icon={<img src={PICTURE} alt="" />} {...(detail ? { detail } : {})} {...(value >= 0 ? { value } : {})} {...(canCancel ? { onCancel: () => {}, cancelLabel: "Cancel" } : {})} />,
        <PaperImageUploadFile scheme={scheme} state={state} name={file} detail={detail} value={value} cancelLabel={canCancel ? "Cancel" : ""} icon={<img src={PICTURE} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />} />,
        ({ real }) => reach(slotted(real, "image-upload-file-cancel")),
        (pair) => {
          const { name, real, paper } = pair;
          comparePart(report, name, real, paper, pair);
          comparePart(report, `${name} thumb`, slotted(real, "image-upload-file-thumb"), layer(paper, "Thumb"), pair);
          comparePart(report, `${name} cancel`, slotted(real, "image-upload-file-cancel"), layer(paper, "Cancel"), pair);
          comparePart(report, `${name} bar`, slotted(real, "image-upload-file-progress"), layer(paper, "Progress"), pair, []);
          for (const [slot, part] of [["name", "Name"], ["value", "Percent"], ["detail", "Detail"]] as const)
            compareText(report, `${name} ${slot}`, slotted(real, `image-upload-file-${slot}`), layer(paper, part), pair);
          compareIcons(report, name, pair);
        },
      );
    for (const isDisabled of [false, true])
      await one(
        scheme,
        `Image upload grid ${state}${isDisabled ? " disabled" : ""}`,
        <ImageUpload.Grid><ImageUpload.Add label="Add images" isDisabled={isDisabled} /></ImageUpload.Grid>,
        <PaperImageUploadGrid scheme={scheme}>{[<PaperImageUploadAdd key="a" scheme={scheme} state={state} isDisabled={isDisabled} />]}</PaperImageUploadGrid>,
        ({ real }) => reach(isDisabled ? null : slotted(real, "image-upload-add")),
        (pair) => {
          comparePart(report, pair.name, pair.real, pair.paper, pair);
          comparePart(report, `${pair.name} add`, slotted(pair.real, "image-upload-add"), layer(pair.paper, "Image upload add"), pair);
          compareIcons(report, pair.name, pair);
        },
      );
    report.done(100);
  });
});
