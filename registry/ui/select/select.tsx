"use client";

import { Select as BaseSelect } from "@base-ui/react/select";
import { Check, ChevronDown } from "griddy-icons";
import { useId, useRef, useState, type ComponentPropsWithoutRef } from "react";

import { cn } from "@/lib/cn";
import { fieldLane } from "@/lib/field-lane";
import { motionMicro } from "@/lib/motion";

import type { OwnedSlot } from "@/lib/data-slot";
/**
 * Absorbs one impedance mismatch, in one place — see the identical note in
 * `modal.tsx`. This repo compiles with `exactOptionalPropertyTypes`; Base UI
 * declares its props the looser way, so spreading our optionals into its parts
 * fails to type-check even when every value is right at runtime. Contained to
 * the one file `check:boundaries` already isolates.
 */
const forBaseUI = <T,>(props: object) => props as T;

export type SelectSize = "lg" | "md" | "sm";

/**
 * Input's control geometry at its default `soft` shape — Input's SIZE joined
 * with its soft INSET (the radius sits in the trigger's base classes).
 *
 * Copied rather than imported because the registry ships components as files a
 * consumer owns — Select cannot reach into Input's module for a private
 * constant. The browser test renders both and compares their COMPUTED height,
 * radius, border, colour and VALUE TYPE, so the two cannot drift apart
 * quietly; asserting `48px` on each would pass while they diverged, which is
 * the only failure that matters here.
 *
 * The text step lives HERE and nowhere else on the trigger. A hard-coded
 * `text-body-md` used to follow this map in the class list and win the merge,
 * so md and sm rendered 14px whatever the map said (#16).
 */
const SIZE = {
  lg: "h-field-lg gap-sm px-field-inset-lg py-sm text-body-md",
  md: "h-field-md gap-xs px-field-inset-md py-sm text-row",
  sm: "h-field-sm gap-xs px-field-inset-sm py-xs text-caption",
} as const satisfies Record<SelectSize, string>;

export interface SelectItem {
  value: string;
  label: string;
  /**
   * A second, muted line under the label — what choosing this option MEANS,
   * for a list where the label alone does not say (a role, a plan, a
   * permission). Shown in the open list only, never in the trigger, and wired
   * to the option as its accessible description.
   */
  description?: string;
  isDisabled?: boolean;
}

export interface SelectProps extends OwnedSlot {
  /**
   * Required — a placeholder is not a label. It disappears the moment a value
   * is chosen, taking the field's name with it (CONVENTIONS §10).
   */
  label: string;
  isLabelHidden?: boolean;
  items: SelectItem[];
  /** Controlled. `null` means nothing is chosen. */
  value?: string | null;
  defaultValue?: string | null;
  /** Always `onValueChange(value)` — never onSelect/onChange (§1). */
  onValueChange?: (value: string | null) => void;
  placeholder?: string;
  size?: SelectSize;
  isDisabled?: boolean;
  /** Persistent guidance. Stays visible alongside an error. */
  helperText?: string;
  /**
   * Marks the field invalid. `errorText` implies this, so it is only needed
   * for a field whose error is reported somewhere else (a form-level summary).
   * Passing both is safe: the field is invalid if either says so (#98).
   */
  isInvalid?: boolean;
  /** The error message. Its presence marks the field invalid. */
  errorText?: string;
  /** Where to portal the panel. See the fuller note in `sheet.tsx`. */
  container?: HTMLElement | null;
  className?: string;
}

/**
 * Choose ONE value from a list.
 *
 * The trigger is Input's control surface, exactly as Multiselect's is: a field
 * is a field, and three components inventing three variants of the same box is
 * how a system stops looking like one.
 *
 * Listbox ARIA, typeahead, roving focus, the value/trigger pairing and
 * dismissal all come from the Base UI behaviour layer (ADR 0012), wrapped so
 * no third-party type reaches a public prop signature.
 */
export function Select({
  label,
  isLabelHidden = false,
  items,
  value,
  defaultValue = null,
  onValueChange,
  placeholder = "Select…",
  size = "lg",
  isDisabled = false,
  helperText,
  isInvalid = false,
  errorText,
  container,
  className,
}: SelectProps) {
  const labelId = useId();
  const helperId = useId();
  const errorId = useId();
  const optionId = useId();
  const invalid = isInvalid || Boolean(errorText);

  /**
   * The density the TRIGGER sits in, carried onto the popup (ADR 0026).
   *
   * The list portals to <body>, which leaves a `[data-ui-density]` subtree
   * (ADR 0020 §4), and Select — unlike Menu or Popover — has no popup part a
   * caller could hand the attribute to. So it is read off the trigger's
   * nearest ancestor when the list opens. Nothing is set without one, so a
   * page with no density attribute renders exactly as before, and one that
   * sets it on <body> is unaffected: the portal inherits the same value.
   */
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [density, setDensity] = useState<string | undefined>(undefined);

  // Both are announced when both exist: an error rarely makes the guidance
  // irrelevant, and dropping it mid-correction is exactly when it is needed.
  const describedBy =
    [errorText ? errorId : null, helperText ? helperId : null].filter(Boolean).join(" ") || undefined;

  return (
    <BaseSelect.Root
      {...forBaseUI<ComponentPropsWithoutRef<typeof BaseSelect.Root>>({
        items,
        ...(value !== undefined ? { value } : {}),
        ...(defaultValue !== undefined ? { defaultValue } : {}),
        disabled: isDisabled,
        ...(onValueChange ? { onValueChange: (next: string | null) => onValueChange(next) } : {}),
        onOpenChange: (open: boolean) => {
          if (open) setDensity(triggerRef.current?.closest("[data-ui-density]")?.getAttribute("data-ui-density") ?? undefined);
        },
      })}
    >
      <div data-slot="select" className={cn("flex w-full min-w-56 flex-col gap-sm", className)}>
        {/* On the control's text lane (lib/field-lane): label, value and
            helper start at one edge. */}
        <span
          id={labelId}
          data-slot="select-label"
          className={cn(
            "text-field-label font-body text-ink-secondary",
            isLabelHidden ? "sr-only" : fieldLane(size),
          )}
        >
          {label}
        </span>

        <BaseSelect.Trigger
          ref={triggerRef}
          {...forBaseUI<ComponentPropsWithoutRef<typeof BaseSelect.Trigger>>({
            "data-slot": "select-trigger",
            "aria-labelledby": labelId,
            ...(describedBy ? { "aria-describedby": describedBy } : {}),
            ...(invalid ? { "aria-invalid": true } : {}),
            className: cn(
              "flex w-full items-center justify-between gap-sm rounded-md",
              // SIZE carries the text step. Nothing after it may name a type
              // role, or it wins the merge and the map stops applying (#16).
              SIZE[size],
              "border-hairline bg-field border-edge-subtle font-body text-ink-primary",
              "transition-[border-color,box-shadow]", motionMicro,
              "enabled:cursor-pointer",
              // One or the other: a hover edge outranks a plain one, so an
              // invalid field would lose its red under the pointer.
              invalid ? "border-danger" : "enabled:hover:border-edge-default",
              "focus-visible:border-edge-focus focus-visible:shadow-(--ui-focus-ring) focus-visible:forced-colors:outline focus-visible:forced-colors:outline-focus focus-visible:outline-none",
              "disabled:cursor-not-allowed disabled:bg-field-disabled disabled:text-ink-disabled",
            ),
          })}
        >
          <span data-slot="select-value" className="min-w-0 flex-1 truncate text-left">
            <BaseSelect.Value>
              {(selected: string | null) => {
                const chosen = items.find((item) => item.value === selected);
                return chosen ? (
                  chosen.label
                ) : (
                  // A placeholder is NOT the accessible name — the label is.
                  // This is only what the box shows while empty.
                  <span className="text-ink-placeholder">{placeholder}</span>
                );
              }}
            </BaseSelect.Value>
          </span>
          <BaseSelect.Icon
            {...forBaseUI<ComponentPropsWithoutRef<typeof BaseSelect.Icon>>({
              "data-slot": "select-icon",
              className: "shrink-0 text-ink-muted [&_svg]:size-4 [&_svg]:shrink-0",
            })}
          >
            <ChevronDown />
          </BaseSelect.Icon>
        </BaseSelect.Trigger>

        <BaseSelect.Portal {...forBaseUI<ComponentPropsWithoutRef<typeof BaseSelect.Portal>>(container ? { container } : {})}>
          <BaseSelect.Positioner
            {...forBaseUI<ComponentPropsWithoutRef<typeof BaseSelect.Positioner>>({
              // Base UI defaults this to TRUE: the panel overlaps the trigger
              // so the selected row's text sits on the trigger's value, iOS
              // style. The sheet draws the panel below the field, and the
              // default also ignores sideOffset — which reads as "the offset
              // prop does nothing" rather than as a positioning mode.
              //
              // Worse for testing: the docs say it "only applies to mouse
              // input", so the panel lands in one place from a click and
              // another from the keyboard. Every test here opened with a real
              // click and passed, because none asserted WHERE it landed.
              alignItemWithTrigger: false,
              sideOffset: 8,
              // Keep the panel off the viewport edge when Base UI flips or
              // shifts it. Flipping and shifting are on by default; what they
              // cannot do is make a panel SMALLER than the space it lands in,
              // which is what `--available-height` below is for (§7c).
              collisionPadding: 8,
              className: "z-(--ui-z-dropdown)",
            })}
          >
            <BaseSelect.Popup
              {...forBaseUI<ComponentPropsWithoutRef<typeof BaseSelect.Popup>>({
                "data-slot": "select-panel",
                ...(density ? { "data-ui-density": density } : {}),
                className: cn(
                  // radius-md over a 4px inset around radius-sm rows:
                  // 4 + 4 = 8, concentric exactly (§6).
                  //
                  // The sheet draws radius-md over an EIGHT-px inset, which
                  // does not close — 4 + 8 wants a 12px outer radius and no
                  // 12px token exists. Of the three numbers, the inset is the
                  // one that carries the least meaning, so it is the one that
                  // moved; both radii are the sheet's own.
                  "min-w-(--anchor-width) rounded-md p-xs",
                  // Never taller or wider than the space Base UI measured.
                  // `max-h-64` was a fixed 256px that knew nothing about the
                  // viewport, so on a short window the panel simply ran off it.
                  "max-h-(--available-height) max-w-(--available-width) overflow-y-auto",
                  "border bg-surface border-edge-subtle shadow-md",
                  "transition-[opacity,scale]", motionMicro,
                  "data-[starting-style]:opacity-0 data-[ending-style]:opacity-0",
                  "data-[starting-style]:scale-(--ui-enter-scale) data-[ending-style]:scale-(--ui-enter-scale)",
                ),
              })}
            >
              {items.map((item, index) => {
                // Ids only when there is a description to point at. The label
                // gets one too, because an option's name is computed from its
                // CONTENT — without aria-labelledby the description would be
                // read twice, once inside the name and once as the description.
                const textId = `${optionId}-${index}-label`;
                const descriptionId = `${optionId}-${index}-description`;
                return (
                  <BaseSelect.Item
                    key={item.value}
                    {...forBaseUI<ComponentPropsWithoutRef<typeof BaseSelect.Item>>({
                      value: item.value,
                      // Typeahead matches the label, never the description.
                      label: item.label,
                      disabled: item.isDisabled ?? false,
                      "data-slot": "select-option",
                      ...(item.description
                        ? { "aria-labelledby": textId, "aria-describedby": descriptionId }
                        : {}),
                      className: cn(
                        // p-md — 12px on every side, as three of the sheet's
                        // four rows draw it and as both of Multiselect's do.
                        // The fourth (GVO-0) is drawn py-lg and is the outlier;
                        // flagged rather than followed.
                        //
                        // The geometry and `text-row` are the menu row's density-
                        // bound ones (ADR 0026): p-md and body-md at default,
                        // a 32px row at dense-md under compact.
                        "flex cursor-pointer items-center gap-sm rounded-sm",
                        "min-h-row px-row-inset py-row-block-inset",
                        "text-row font-body text-ink-primary",
                        // The highlight fill eases at micro, as Menu's and
                        // Combobox's rows do.
                        "transition-[background-color]", motionMicro,
                        "data-[highlighted]:bg-hover",
                        "data-[selected]:font-bold",
                        "data-[disabled]:cursor-not-allowed data-[disabled]:text-ink-disabled",
                      ),
                    })}
                  >
                    {/* Label over description, 4px apart — Radio's stack. A div,
                        because ItemText renders one and a span may not hold it. */}
                    <div data-slot="select-option-text" className="flex min-w-0 flex-1 flex-col gap-xs">
                      <BaseSelect.ItemText
                        {...forBaseUI<ComponentPropsWithoutRef<typeof BaseSelect.ItemText>>({
                          ...(item.description ? { id: textId } : {}),
                          className: "min-w-0 truncate",
                        })}
                      >
                        {item.label}
                      </BaseSelect.ItemText>
                      {item.description && (
                        // Wraps rather than truncates: a description cut off
                        // mid-sentence is the half of a permission that matters.
                        <span
                          id={descriptionId}
                          data-slot="select-option-description"
                          className={cn(
                            "text-caption font-body",
                            item.isDisabled ? "text-ink-disabled" : "text-ink-muted",
                          )}
                        >
                          {item.description}
                        </span>
                      )}
                    </div>
                    {/*
                      A tick, not colour alone. The selected row also goes bold —
                      two channels, because conveying selection by fill only is
                      WCAG 1.4.1, and the highlighted row already owns a fill.
                    */}
                    <BaseSelect.ItemIndicator
                      {...forBaseUI<ComponentPropsWithoutRef<typeof BaseSelect.ItemIndicator>>({
                        "data-slot": "select-indicator",
                        className: "shrink-0 text-ink-primary [&_svg]:size-4 [&_svg]:shrink-0",
                      })}
                    >
                      <Check />
                    </BaseSelect.ItemIndicator>
                  </BaseSelect.Item>
                );
              })}
            </BaseSelect.Popup>
          </BaseSelect.Positioner>
        </BaseSelect.Portal>

        {errorText && (
          <p data-slot="select-error" id={errorId} className={cn(fieldLane(size), "text-caption font-body text-danger")}>
            {errorText}
          </p>
        )}
        {helperText && (
          <p data-slot="select-helper" id={helperId} className={cn(fieldLane(size), "text-caption font-body text-ink-muted")}>
            {helperText}
          </p>
        )}
      </div>
    </BaseSelect.Root>
  );
}
