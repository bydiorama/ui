"use client";

import { Combobox as BaseCombobox } from "@base-ui/react/combobox";
import { Check, ChevronDown, Close, Search } from "griddy-icons";
import { useId, useRef, type ComponentPropsWithoutRef } from "react";

import { cn } from "@/lib/cn";
import { motionMicro } from "@/lib/motion";
import { Badge } from "@/ui/badge";
import { Count } from "@/ui/count";

import type { OwnedSlot } from "@/lib/data-slot";
/** See the identical note in popover.tsx — one shim, one file. */
const forBaseUI = <T,>(props: object) => props as T;

/**
 * Control geometry, taken from Input rather than re-derived — the trigger is
 * the same control surface, so the two must not drift. Input: 48 / 40 / 32,
 * with a 14 / 14 / 12px value. The text step lives here and nowhere else on
 * the trigger: a hard-coded `text-body-md` after this map used to win the
 * merge, the bug Select had too (#16).
 */
export type MultiselectSize = "lg" | "md" | "sm";

const SIZE = {
  lg: "h-field-lg px-lg text-body-md",
  md: "h-field-md px-md text-row",
  sm: "h-field-sm px-sm text-caption",
} as const satisfies Record<MultiselectSize, string>;

/**
 * The text lane for the label: the trigger's hairline plus its inline
 * padding, so the label starts where the trigger's text does (lib/field-lane
 * gives the field family's lane). Its own map, because this trigger pads with
 * spacing steps rather than the density field insets the rest of the family
 * uses — a divergence recorded in the doc's knownGaps.
 */
const LANE = {
  lg: "px-[calc(var(--ui-stroke-hairline)+var(--ui-space-lg))]",
  md: "px-[calc(var(--ui-stroke-hairline)+var(--ui-space-md))]",
  sm: "px-[calc(var(--ui-stroke-hairline)+var(--ui-space-sm))]",
} as const satisfies Record<MultiselectSize, string>;

export interface MultiselectItem {
  value: string;
  label: string;
  isDisabled?: boolean;
}

export interface MultiselectProps extends OwnedSlot {
  /**
   * Required — every control has a name (§10). Use `isLabelHidden` when the
   * design shows none; a placeholder is not a label.
   */
  label: string;
  isLabelHidden?: boolean;
  /** Matches Input's control heights: 48 / 40 / 32. */
  size?: MultiselectSize;
  items: readonly MultiselectItem[];
  /** Controlled selection, by item value. */
  value?: readonly string[];
  defaultValue?: readonly string[];
  onValueChange?: (value: string[]) => void;
  /** Shown in the trigger when nothing is selected. */
  placeholder?: string;
  searchPlaceholder?: string;
  /** Shown in the list when the search matches nothing. */
  emptyMessage?: string;
  isDisabled?: boolean;
  className?: string;
}

/**
 * A filterable list of options where more than one can be chosen, with the
 * selection shown as removable chips beneath the trigger.
 *
 * The hardest ARIA pattern in the library, which is why none of it is written
 * here: the listbox/combobox roles, `aria-multiselectable`, active-descendant
 * management, typeahead, filtering and dismissal all come from Base UI
 * (ADR 0012). What lives here is the API, the anatomy and the design.
 *
 * The rows reuse Checkbox's *visual language* but not the Checkbox component.
 * The row itself is the option and carries the semantics; nesting a real
 * `<input type="checkbox">` inside `role="option"` would put a second control
 * inside the first, which is worse than the duplication it avoids.
 */
export function Multiselect({
  label,
  isLabelHidden = false,
  size = "lg",
  items,
  value,
  defaultValue,
  onValueChange,
  placeholder = "Select",
  searchPlaceholder = "Search",
  emptyMessage = "No matches",
  isDisabled = false,
  className,
}: MultiselectProps) {
  const labelId = useId();
  // Theme variables are INHERITED custom properties, so a portal to
  // document.body leaves the brand scope behind and the panel silently falls
  // back to theme zero. Anchoring the portal to this field's own root keeps
  // the panel inside whatever scope the field is in.
  const rootRef = useRef<HTMLDivElement | null>(null);
  const byValue = new Map(items.map((item) => [item.value, item]));

  return (
    <BaseCombobox.Root
      {...forBaseUI<ComponentPropsWithoutRef<typeof BaseCombobox.Root>>({
        items: items as MultiselectItem[],
        multiple: true,
        disabled: isDisabled,
        itemToStringLabel: (item: MultiselectItem) => item.label,
        ...(value !== undefined ? { value: value.map((v) => byValue.get(v)).filter(Boolean) } : {}),
        ...(defaultValue !== undefined
          ? { defaultValue: defaultValue.map((v) => byValue.get(v)).filter(Boolean) }
          : {}),
        ...(onValueChange
          ? {
              onValueChange: (next: MultiselectItem[]) =>
                onValueChange(next.map((item) => item.value)),
            }
          : {}),
      })}
    >
      <div ref={rootRef} data-slot="multiselect" className={cn("flex w-full min-w-56 flex-col gap-sm", className)}>
        {/* On the trigger's text lane, as every field's label is. */}
        <span
          id={labelId}
          data-slot="multiselect-label"
          className={cn(
            "text-field-label font-body text-ink-secondary",
            isLabelHidden ? "sr-only" : LANE[size],
          )}
        >
          {label}
        </span>

        <BaseCombobox.Trigger
          {...forBaseUI<ComponentPropsWithoutRef<typeof BaseCombobox.Trigger>>({
            "data-slot": "multiselect-trigger",
            "aria-labelledby": labelId,
            className: cn(
              "flex w-full items-center justify-between gap-sm rounded-md",
              SIZE[size],
              "border-hairline bg-field border-edge-subtle font-body text-ink-primary",
              "transition-[border-color,box-shadow]", motionMicro,
              "enabled:hover:border-edge-default enabled:cursor-pointer",
              "focus-visible:border-edge-focus focus-visible:shadow-(--ui-focus-ring) focus-visible:forced-colors:outline focus-visible:forced-colors:outline-focus focus-visible:outline-none",
              "disabled:cursor-not-allowed disabled:bg-field-disabled disabled:text-ink-disabled",
            ),
          })}
        >
          {/* ComboboxValue takes only `children` — no className — so the
              styling lives on a span around it. */}
          <span data-slot="multiselect-value" className="min-w-0 flex-1 truncate text-left">
            <BaseCombobox.Value>
              {(selected: MultiselectItem[]) =>
                selected.length === 0 ? (
                  <span className="text-ink-placeholder">{placeholder}</span>
                ) : (
                  // Count rolls only the digit that changed; its text is
                  // always the plain number, so this still reads "3 selected".
                  <>
                    <Count value={selected.length} /> selected
                  </>
                )
              }
            </BaseCombobox.Value>
          </span>
          <ChevronDown size={16} aria-hidden="true" className="shrink-0 text-ink-secondary" />
        </BaseCombobox.Trigger>

        {/*
          Chips are our own Badge with a real remove button, rather than Base
          UI's Chip parts: a chip here is a label plus one control, and the
          Badge already owns that shape. See knownGaps for what that forgoes.
        */}
        <BaseCombobox.Chips
          {...forBaseUI<ComponentPropsWithoutRef<typeof BaseCombobox.Chips>>({
            "data-slot": "multiselect-chips",
            className: "flex flex-wrap items-center gap-sm px-xs empty:hidden",
          })}
        >
          <BaseCombobox.Value>
            {(selected: MultiselectItem[]) =>
              selected.map((item) => (
                // Combobox.Chip supplies the context ChipRemove needs, so the
                // Badge nests inside it. `contents` keeps the wrapper out of
                // the layout — the Badge stays the chip, visually and in the
                // DOM box tree.
                <BaseCombobox.Chip
                  key={item.value}
                  {...forBaseUI<ComponentPropsWithoutRef<typeof BaseCombobox.Chip>>({
                    value: item,
                    className: "contents",
                  })}
                >
                  <Badge
                   
                    iconEnd={
                      <BaseCombobox.ChipRemove
                        {...forBaseUI<ComponentPropsWithoutRef<typeof BaseCombobox.ChipRemove>>({
                          "aria-label": `Remove ${item.label}`,
                          className:
                            "flex size-4 cursor-pointer items-center justify-center rounded-sm text-current",
                        })}
                      >
                        <Close size={12} aria-hidden="true" />
                      </BaseCombobox.ChipRemove>
                    }
                  >
                    {item.label}
                  </Badge>
                </BaseCombobox.Chip>
              ))
            }
          </BaseCombobox.Value>
        </BaseCombobox.Chips>

        <BaseCombobox.Portal container={rootRef} className="contents">
          <BaseCombobox.Positioner
            sideOffset={8}
            // Off the viewport edge when Base UI flips or shifts (§7c).
            collisionPadding={8}
            className="z-(--ui-z-dropdown)"
          >
            <BaseCombobox.Popup
              {...forBaseUI<ComponentPropsWithoutRef<typeof BaseCombobox.Popup>>({
                "data-slot": "multiselect-panel",
                className: cn(
                  // radius-md over a 4px inset around radius-sm children —
                  // the search field and every row — so 4 + 4 = 8, concentric
                  // exactly (§6). See the fuller note in select.tsx: the sheet
                  // draws an 8px inset, which does not close on any radius the
                  // scale has.
                  "flex w-(--anchor-width) min-w-64 flex-col overflow-clip rounded-md p-xs",
                  // Never taller or wider than the space Base UI measured, so
                  // the panel cannot run off a short window (§7c).
                  "max-h-(--available-height) max-w-(--available-width)",
                  "bg-surface border border-edge-subtle shadow-md",
                  "transition-[opacity]", motionMicro,
                  "data-[starting-style]:opacity-0 data-[ending-style]:opacity-0",
                ),
              })}
            >
              <div className="pb-xs">
                <div className="flex h-field-md items-center gap-sm rounded-sm bg-field px-lg py-xs ring ring-edge-subtle focus-within:ring-edge-focus">
                  <BaseCombobox.Input
                    {...forBaseUI<ComponentPropsWithoutRef<typeof BaseCombobox.Input>>({
                      "data-slot": "multiselect-search",
                      placeholder: searchPlaceholder,
                      "aria-label": `Search ${label}`,
                      className:
                        "min-w-0 flex-1 bg-transparent text-button-sm font-body text-ink-primary placeholder:text-ink-placeholder outline-none",
                    })}
                  />
                  <Search size={16} aria-hidden="true" className="shrink-0 text-ink-secondary" />
                </div>
              </div>

              <BaseCombobox.List
                {...forBaseUI<ComponentPropsWithoutRef<typeof BaseCombobox.List>>({
                  "data-slot": "multiselect-list",
                  // `min-h-0` so the list can actually shrink inside the
                  // capped panel — a flex child's default min-height is
                  // auto, which refuses to go below its content and pushes
                  // the panel past the cap it was just given.
                  className: "flex min-h-0 flex-1 flex-col gap-sm overflow-y-auto",
                })}
              >
                {(item: MultiselectItem) => (
                  <BaseCombobox.Item
                    key={item.value}
                    {...forBaseUI<ComponentPropsWithoutRef<typeof BaseCombobox.Item>>({
                      value: item,
                      disabled: item.isDisabled,
                      "data-slot": "multiselect-option",
                      className: cn(
                        // The menu row's density-bound geometry (ADR 0026);
                        // the type is already 12px and does not step.
                        "flex cursor-pointer items-center gap-sm rounded-sm",
                        "min-h-row px-row-inset py-row-block-inset",
                        "text-button-sm font-body text-ink-primary",
                        // Highlight and selection fills ease at micro, as
                        // Menu's and Combobox's rows do.
                        "transition-[background-color]", motionMicro,
                        // The highlight wins over the selected fill: for the
                        // arrow keys it is the only sign of where they are.
                        "data-[selected]:bg-elevated not-data-[disabled]:data-[highlighted]:bg-hover",
                        "data-[disabled]:cursor-not-allowed data-[disabled]:text-ink-disabled",
                      ),
                    })}
                  >
                    {/*
                      Checkbox's visual language, not the Checkbox component —
                      the option itself is the control.
                    */}
                    <span
                      aria-hidden="true"
                      data-slot="multiselect-option-box"
                      className={cn(
                        "flex size-4.5 shrink-0 items-center justify-center rounded-sm border",
                        // Checkbox's box eases its fill and edge the same way.
                        "transition-[background-color,border-color]", motionMicro,
                        // Disabled says so whether or not it is selected, as
                        // Checkbox's box does.
                        item.isDisabled
                          ? "bg-sunken border-edge-subtle text-ink-disabled"
                          : "bg-surface border-edge-control in-data-[selected]:bg-accent in-data-[selected]:border-accent in-data-[selected]:text-ink-on-accent",
                      )}
                    >
                      <BaseCombobox.ItemIndicator>
                        <Check size={14} aria-hidden="true" />
                      </BaseCombobox.ItemIndicator>
                    </span>
                    <span className="flex-1">{item.label}</span>
                  </BaseCombobox.Item>
                )}
              </BaseCombobox.List>

              <BaseCombobox.Empty
                {...forBaseUI<ComponentPropsWithoutRef<typeof BaseCombobox.Empty>>({
                  "data-slot": "multiselect-empty",
                  className: "px-lg text-button-sm font-body text-ink-muted empty:hidden not-empty:pb-md",
                })}
              >
                {emptyMessage}
              </BaseCombobox.Empty>
            </BaseCombobox.Popup>
          </BaseCombobox.Positioner>
        </BaseCombobox.Portal>
      </div>
    </BaseCombobox.Root>
  );
}
