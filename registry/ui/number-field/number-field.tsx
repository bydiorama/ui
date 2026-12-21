"use client";

import { NumberField as BaseNumberField } from "@base-ui/react/number-field";
import {
  forwardRef,
  useId,
  type ComponentPropsWithoutRef,
  type InputHTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { Minus, Plus } from "griddy-icons";

import { cn } from "@/lib/cn";
import { fieldLane } from "@/lib/field-lane";
import { motionMicro } from "@/lib/motion";
import { useControllableState } from "@/hooks/use-controllable-state";
import { Presence } from "@/ui/presence";

import type { OwnedSlot } from "@/lib/data-slot";

/** See the identical note in select.tsx — one shim per Base UI file. */
const forBaseUI = <T,>(props: object) => props as T;

export type NumberFieldSize = "lg" | "md" | "sm";

/** The ground the field is cut from — Input's `surface`, for the same reason (ADR 0017). */
export type NumberFieldSurface = "page" | "chrome";

/**
 * Input's enabled and disabled fills, paired by ground. Copied rather than
 * imported, as Select copies Input's geometry: a consumer owns each file, and
 * the browser test compares the two fields' computed fills instead.
 */
const SURFACE = {
  page: { rest: "bg-field", disabled: "bg-field-disabled" },
  chrome: { rest: "bg-field-chrome", disabled: "bg-field-chrome-disabled" },
} as const satisfies Record<NumberFieldSurface, { rest: string; disabled: string }>;

/**
 * Input's height and value type per size: 48 / 40 / 32 with body-md, the
 * density-stepped row role and caption. There is no inline padding: the
 * steppers sit flush against the hairline, and the value is centred between
 * them.
 */
const SIZE = {
  lg: "h-field-lg text-body-md",
  md: "h-field-md text-row",
  sm: "h-field-sm text-caption",
} as const satisfies Record<NumberFieldSize, string>;

/**
 * The stepper cell is a SQUARE the height of the field's inside: the field
 * height minus the hairline above and below. Written from the two tokens,
 * not as `aspect-square`, so it follows density and a brand's stroke, and
 * so the Paper version (which cannot read a ratio) draws the same width.
 *
 *   lg 48 − 3 = 45    md 40 − 3 = 37    sm 32 − 3 = 29
 *
 * The sheet drew the large cell 48 wide in a 45px-tall field; it is square
 * here, like the other two.
 */
const CELL = {
  lg: "w-[calc(var(--ui-field-lg-height)-2*var(--ui-stroke-hairline))]",
  md: "w-[calc(var(--ui-field-md-height)-2*var(--ui-stroke-hairline))]",
  sm: "w-[calc(var(--ui-field-sm-height)-2*var(--ui-stroke-hairline))]",
} as const satisfies Record<NumberFieldSize, string>;

interface NumberFieldBaseProps
  extends Pick<
    InputHTMLAttributes<HTMLInputElement>,
    "id" | "name" | "form" | "placeholder" | "autoFocus" | "onFocus" | "onBlur" | "aria-describedby"
  > {
  /**
   * Required — every field has a label (CONVENTIONS §10). Use `isLabelHidden`
   * when the design shows none.
   */
  label: string;
  isLabelHidden?: boolean;
  /**
   * The names of the − and + buttons, REQUIRED, as on Slider's steppers. The
   * behaviour layer would otherwise announce English words this component
   * cannot translate (§9): "Decrease quantity", "Fewer guests".
   */
  decrementLabel: string;
  incrementLabel: string;
  /** Controlled. `null` is an empty field. */
  value?: number | null;
  defaultValue?: number | null;
  /**
   * The number after every change: typing a parseable number, a step, a
   * press, or the reformat on blur. `null` when the field is emptied.
   */
  onValueChange?: (value: number | null) => void;
  /** No bound when left out. Home jumps here, and the − button stops here. */
  min?: number;
  /** No bound when left out. End jumps here, and the + button stops here. */
  max?: number;
  /**
   * What the buttons and the arrow keys add. Default 1. Not a rule about what
   * may be typed: a value between steps is kept, and a form submits it.
   */
  step?: number;
  /**
   * What Page Up / Page Down and Shift with an arrow add. Default 10. Keep it
   * a multiple of `step`, or a press lands between steps: with a step of 50,
   * 250 goes to 260. In a percent field 10 is 1,000%.
   */
  largeStep?: number;
  /**
   * How the value is written, as `Intl.NumberFormat` options: a currency, a
   * percent, a unit, a fixed number of decimals. Typing is parsed back with
   * the same options, and a screen reader hears the same text.
   */
  formatOptions?: Intl.NumberFormatOptions;
  /** The locale the value is formatted and parsed in. The runtime's when left out. */
  locale?: string;
  size?: NumberFieldSize;
  /** Which ground the field is cut from (ADR 0017): `chrome` inside a panel or sheet. */
  surface?: NumberFieldSurface;
  isDisabled?: boolean;
  /** Focusable and selectable, but the value cannot change; the buttons are drawn off. */
  isReadOnly?: boolean;
  isRequired?: boolean;
  /**
   * Marks the field invalid. `errorText` implies this, so it is only needed
   * for a field whose error is reported somewhere else (#98).
   */
  isInvalid?: boolean;
  /** Persistent guidance. Stays visible alongside an error. */
  helperText?: string;
  /** The error message. Its presence marks the field invalid. */
  errorText?: string;
  className?: string;
}

export type NumberFieldProps = NumberFieldBaseProps & OwnedSlot;

/**
 * A number typed or stepped: a field with − and + at its ends.
 *
 * The behaviour is Base UI's (ADR 0012) — parsing and formatting through
 * `Intl`, a typing filter that knows the locale's decimal and grouping marks,
 * press-and-hold on the buttons, clamping, and a hidden input for forms —
 * wrapped so no third-party type reaches the signature. Three things are
 * added on top, because the behaviour layer leaves them out:
 *
 * - the input is a `spinbutton` with its value, bounds and value text, where
 *   Base UI renders a text box with an English role description;
 * - Page Up and Page Down step by `largeStep` (Base UI binds only
 *   Shift+arrow to it);
 * - the button names are props.
 */
export const NumberField = forwardRef<HTMLInputElement, NumberFieldProps>(function NumberField(
  {
    label,
    isLabelHidden = false,
    decrementLabel,
    incrementLabel,
    value,
    defaultValue = null,
    onValueChange,
    min,
    max,
    step = 1,
    largeStep = 10,
    formatOptions,
    locale,
    size = "lg",
    surface = "page",
    isDisabled = false,
    isReadOnly = false,
    isRequired = false,
    isInvalid = false,
    helperText,
    errorText,
    className,
    id,
    name,
    form,
    placeholder,
    autoFocus,
    onFocus,
    onBlur,
    "aria-describedby": consumerDescribedBy,
  },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const helperId = `${inputId}-helper`;
  const errorId = `${inputId}-error`;
  const invalid = isInvalid || Boolean(errorText);
  const lane = fieldLane(size);

  // Held here, controlled or not, because the spinbutton's aria-valuenow and
  // aria-valuetext read it, and Base UI's root exposes its value to no child.
  const [current, setCurrent] = useControllableState<number | null>({
    value,
    defaultValue,
    onChange: onValueChange,
  });

  const describedBy =
    [errorText ? errorId : null, helperText ? helperId : null, consumerDescribedBy].filter(Boolean).join(" ") ||
    undefined;

  // What is shown is what is heard: "$1,200.00", "25%", not "1200" and "0.25".
  const valueText = current === null ? undefined : new Intl.NumberFormat(locale, formatOptions).format(current);

  /**
   * Page Up / Page Down are Shift+Up / Shift+Down, re-dispatched as those keys
   * so the step goes through Base UI's own keyboard path. Setting the value
   * from here instead would skip what that path does around it: it commits
   * the step, and it reformats the text when the user has typed since the
   * last step — a controlled value alone leaves "12" on screen after the
   * number has moved on to 20.
   */
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "PageUp" && event.key !== "PageDown") return;
    // A field that cannot step leaves the page to scroll, and a modifier makes
    // it the browser's key: Ctrl+Page Up changes tabs.
    if (isReadOnly || isDisabled) return;
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    event.currentTarget.dispatchEvent(
      new globalThis.KeyboardEvent("keydown", {
        key: event.key === "PageUp" ? "ArrowUp" : "ArrowDown",
        shiftKey: true,
        bubbles: true,
        cancelable: true,
      }),
    );
  };

  const stepper = (kind: "decrement" | "increment", icon: ReactNode) => {
    const Part = kind === "decrement" ? BaseNumberField.Decrement : BaseNumberField.Increment;
    return (
      <Part
        {...forBaseUI<ComponentPropsWithoutRef<typeof Part>>({
          "data-slot": `number-field-${kind}`,
          "aria-label": kind === "decrement" ? decrementLabel : incrementLabel,
          className: cn(
            // The CELL is the button, so the target is the whole square —
            // 45 / 37 / 29 at default density and 25 at compact sm, over the
            // 24px floor (SC 2.5.8) — while the face is painted 2px inside it.
            "group/stepper flex shrink-0 p-[2px]",
            CELL[size],
            // Off is native `disabled` at a bound and when the field is
            // disabled, and `aria-disabled` when it is read-only: Base UI
            // keeps a read-only stepper enabled. Both are drawn alike.
            "cursor-pointer disabled:cursor-not-allowed aria-disabled:cursor-not-allowed",
          ),
        })}
      >
        <span
          data-slot="number-field-stepper-face"
          className={cn(
            "flex size-full items-center justify-center",
            // Concentric with the field's corner: its radius minus the
            // hairline and the 2px inset (8 − 1.5 − 2 = 4.5 in theme zero).
            "rounded-[calc(var(--ui-radius-md)-var(--ui-stroke-hairline)-2px)]",
            // The chrome control's fill and states (@/lib/chrome-control),
            // at the cell's size rather than its fixed 32px.
            "bg-elevated text-ink-secondary [&_svg]:size-4 [&_svg]:shrink-0",
            "transition-[background-color,color]", motionMicro,
            "group-enabled/stepper:group-not-aria-disabled/stepper:group-hover/stepper:bg-hover",
            "group-enabled/stepper:group-not-aria-disabled/stepper:group-active/stepper:bg-active",
            "group-disabled/stepper:bg-sunken group-disabled/stepper:text-ink-disabled",
            "group-aria-disabled/stepper:bg-sunken group-aria-disabled/stepper:text-ink-disabled",
          )}
        >
          {icon}
        </span>
      </Part>
    );
  };

  return (
    <BaseNumberField.Root
      {...forBaseUI<ComponentPropsWithoutRef<typeof BaseNumberField.Root>>({
        id: inputId,
        value: current,
        onValueChange: (next: number | null) => setCurrent(next),
        ...(min !== undefined ? { min } : {}),
        ...(max !== undefined ? { max } : {}),
        step,
        // Alt+arrow takes the small step. Its default is 0.1, which puts a
        // whole-number field between its own steps; it is the step here.
        smallStep: step,
        largeStep,
        // A stepped value lands on the step grid: 1.3 steps to 2, not 2.3.
        snapOnStep: true,
        ...(formatOptions ? { format: formatOptions } : {}),
        ...(locale ? { locale } : {}),
        disabled: isDisabled,
        readOnly: isReadOnly,
        required: isRequired,
        // The hidden number input a form reads. Base UI gives it `step`, and
        // with a `min` the browser then refuses a value between steps: €12.50
        // in a whole-euro field blocks the submit with nothing marked. `step`
        // is what the buttons add, so validation takes any. A new function each
        // render, so it runs again after React writes a changed `step`.
        inputRef: (node: HTMLInputElement | null) => {
          if (node) node.step = "any";
        },
        ...(name ? { name } : {}),
        ...(form ? { form } : {}),
        // `className` lands on the outermost node (§5), so it sizes the field.
        "data-slot": "number-field",
        className: cn("flex flex-col", className),
      })}
    >
      <label
        data-slot="number-field-label"
        htmlFor={inputId}
        className={cn("text-field-label font-body text-ink-secondary", isLabelHidden ? "sr-only" : lane)}
      >
        {label}
        {isRequired && (
          <span aria-hidden="true" className="text-danger">
            {" *"}
          </span>
        )}
      </label>

      <BaseNumberField.Group
        {...forBaseUI<ComponentPropsWithoutRef<typeof BaseNumberField.Group>>({
          "data-slot": "number-field-control",
          "data-size": size,
          "data-invalid": invalid || undefined,
          className: cn(
            // Input's control surface: the hairline, the ground's fill, and
            // the edge and ring drawn on focus-within, since focus sits in the
            // input. 1.5px computes to 1px at DPR 1 — see input.tsx.
            "flex w-full shrink-0 items-stretch overflow-clip rounded-md border-hairline border-edge-subtle",
            !isLabelHidden && "mt-sm",
            "transition-[border-color,box-shadow,background-color]", motionMicro,
            isDisabled ? SURFACE[surface].disabled : SURFACE[surface].rest,
            !isDisabled && "not-has-aria-invalid:hover:border-edge-default",
            // Read from the input's aria-invalid, as Input does (#34).
            "has-aria-invalid:not-focus-within:border-danger",
            "focus-within:border-edge-focus focus-within:shadow-(--ui-focus-ring)",
            "focus-within:forced-colors:outline focus-within:forced-colors:outline-focus",
            SIZE[size],
          ),
        })}
      >
        {stepper("decrement", <Minus aria-hidden="true" />)}
        <BaseNumberField.Input
          ref={ref}
          {...forBaseUI<ComponentPropsWithoutRef<typeof BaseNumberField.Input>>({
            "data-slot": "number-field-input",
            // A spinbutton, with its value and bounds. Base UI renders a text
            // box with aria-roledescription="Number field" — English, and a
            // description a screen reader reads in place of a role it already
            // knows how to announce in the user's language.
            role: "spinbutton",
            "aria-roledescription": undefined,
            "aria-valuenow": current ?? undefined,
            "aria-valuemin": min,
            "aria-valuemax": max,
            "aria-valuetext": valueText,
            "aria-invalid": invalid || undefined,
            "aria-describedby": describedBy,
            ...(placeholder !== undefined ? { placeholder } : {}),
            ...(autoFocus ? { autoFocus } : {}),
            ...(onFocus ? { onFocus } : {}),
            ...(onBlur ? { onBlur } : {}),
            onKeyDown,
            className: cn(
              "min-w-0 flex-1 bg-transparent text-center tabular-nums text-ink-primary placeholder:text-ink-placeholder",
              "font-body font-medium",
              // Safe here: the control draws the focus ring, not the input.
              "outline-none",
              "disabled:cursor-not-allowed disabled:text-ink-disabled",
            ),
          })}
        />
        {stepper("increment", <Plus aria-hidden="true" />)}
      </BaseNumberField.Group>

      {/* Input's message rows, folding in and out (ADR 0028 §6). */}
      <Presence kind="collapse">
        {errorText ? (
          <p key="error" data-slot="number-field-error" id={errorId} className={cn("text-caption font-body text-danger before:block before:h-sm", lane)}>
            {errorText}
          </p>
        ) : null}
        {helperText ? (
          <p key="helper" data-slot="number-field-helper" id={helperId} className={cn("text-caption font-body text-ink-muted before:block before:h-sm", lane)}>
            {helperText}
          </p>
        ) : null}
      </Presence>
    </BaseNumberField.Root>
  );
});
