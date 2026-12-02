import { forwardRef, useId, type ChangeEvent, type InputHTMLAttributes, type ReactElement } from "react";

import { cn } from "@/lib/cn";
import { fieldLane } from "@/lib/field-lane";
import { motionMicro } from "@/lib/motion";
import { Presence } from "@/ui/presence";

import type { OwnedSlot } from "@/lib/data-slot";
export type InputSize = "lg" | "md" | "sm";

/** The ground the field is cut from — see the `surface` prop (ADR 0017). */
export type InputSurface = "page" | "chrome";

/**
 * The enabled and disabled fills, PAIRED by ground.
 *
 * Paired rather than picked separately because the page's disabled fill and
 * chrome's enabled fill are the same colour in theme zero: neutral-90 under a
 * white page reads as unavailable, and the identical neutral-90 inside a
 * neutral-95 inspector reads as a well. Choosing them independently is exactly
 * how the editor's recessed field came to be drawn in the disabled fill.
 */
const SURFACE = {
  page: { rest: "bg-field", disabled: "bg-field-disabled" },
  chrome: { rest: "bg-field-chrome", disabled: "bg-field-chrome-disabled" },
} as const satisfies Record<InputSurface, { rest: string; disabled: string }>;

/**
 * `soft` and `full`, the two words Button and Avatar use for the same two
 * shapes (CONVENTIONS §2). `soft` is the default and the form a form draws;
 * `full` is the pill a search field or a composer-style prompt draws.
 */
export type InputShape = "soft" | "full";

/**
 * Geometry per size, transcribed from the approved design.
 *
 * Heights are 48/40/32 — all three clear the 24px WCAG 2.5.8 floor, and `lg`
 * is the 44px+ touch target for primary forms.
 *
 * The value is `body-md` (14px) at lg AND md: the owner's frames draw every
 * 40px field value at body-md, and a row mixing an Input with a Select at md
 * read as two type styles while this said caption (#16). `sm` stays caption.
 * The field tokens carry no type step at all — ADR 0020 §4 keeps type out of
 * density — so this map is the only authority, and at sm a 14px value's
 * 21.7px line would leave 3px of block padding in a compact 28px field.
 *
 * Inline padding and radius are NOT here: they depend on the shape too, so
 * they live in INSET below.
 */
const SIZE = {
  lg: "h-field-lg gap-sm py-sm text-body-md",
  md: "h-field-md gap-xs py-sm text-row",
  sm: "h-field-sm gap-xs py-xs text-caption",
} as const satisfies Record<InputSize, string>;

/**
 * Radius and inline padding, by shape and size.
 *
 * `soft` is the field inset from the density tokens, unchanged. `full` is a
 * capsule, and a capsule's ends curve in on the text, so its inset is one
 * spacing step (4px) wider: 16 / 12 / 12 at default density, about a third
 * of the height — the proportion Button's own pill keeps. Written as a calc
 * on the density token rather than as a fixed step, so it still moves with
 * `data-ui-density` the way the soft inset does.
 *
 * A pill's trailing control is a ROUND one (a submit), and a circle inside a
 * capsule only reads as concentric when its end gap equals its top gap. The
 * top gap is set by centring — (field − control) / 2 — so the end padding
 * collapses to the gap minus the edge when the last child is a button. The
 * gap is computed from the two height tokens rather than written as a
 * spacing step, so the circle stays concentric under every density: the
 * fixed 8 / 8 / 4px it replaced held at default density only (compact's md
 * field has a 6px gap). Asserted in the browser test.
 *
 * A SOFT field holding a Button at its end grows its corner to wrap the
 * Button's: the field's radius is the Button's plus the gap, and the end gap
 * matches the top one. Theme zero: 16px around a 32px Button in the 48px
 * field (8 + 8), 12px at md (4 + 8), 8px at sm (4 + 4). The Button keeps the
 * system's control radius and the field is the corner that is derived, as a
 * corner inside another always is. Drawn 8 in 8, the inner corner read as
 * rounder than the outer one (bydiorama/ui-evals, results/2026-12-02-step-6.md).
 * Keyed to Button's `data-slot`, not to any <button>, so a password field's
 * bare reveal glyph keeps the corner every other field has. A project that
 * wants every field's corner the same steps the Button's radius down
 * instead: the Button's radius becomes the field's minus the gap, never
 * under --ui-radius-sm.
 */
const INSET = {
  soft: {
    lg: "rounded-md px-field-inset-lg has-[>[data-slot=button]:last-child]:rounded-[calc(var(--ui-radius-md)+(var(--ui-field-lg-height)-var(--ui-control-md-height))/2)] has-[>[data-slot=button]:last-child]:pe-[calc((var(--ui-field-lg-height)-var(--ui-control-md-height))/2-var(--ui-stroke-hairline))]",
    md: "rounded-md px-field-inset-md has-[>[data-slot=button]:last-child]:rounded-[calc(var(--ui-radius-sm)+(var(--ui-field-md-height)-var(--ui-control-sm-height))/2)] has-[>[data-slot=button]:last-child]:pe-[calc((var(--ui-field-md-height)-var(--ui-control-sm-height))/2-var(--ui-stroke-hairline))]",
    sm: "rounded-md px-field-inset-sm has-[>[data-slot=button]:last-child]:rounded-[calc(var(--ui-radius-sm)+(var(--ui-field-sm-height)-var(--ui-control-sm-height))/2)] has-[>[data-slot=button]:last-child]:pe-[calc((var(--ui-field-sm-height)-var(--ui-control-sm-height))/2-var(--ui-stroke-hairline))]",
  },
  full: {
    lg: "rounded-full px-[calc(var(--ui-field-lg-inset)+var(--ui-space-xs))] has-[>button:last-child]:pe-[calc((var(--ui-field-lg-height)-var(--ui-control-md-height))/2-var(--ui-stroke-hairline))]",
    md: "rounded-full px-[calc(var(--ui-field-md-inset)+var(--ui-space-xs))] has-[>button:last-child]:pe-[calc((var(--ui-field-md-height)-var(--ui-control-sm-height))/2-var(--ui-stroke-hairline))]",
    sm: "rounded-full px-[calc(var(--ui-field-sm-inset)+var(--ui-space-xs))] has-[>button:last-child]:pe-[calc((var(--ui-field-sm-height)-var(--ui-control-sm-height))/2-var(--ui-stroke-hairline))]",
  },
} as const satisfies Record<InputShape, Record<InputSize, string>>;

const THEMED_INSET = {
  sm: "rounded-[var(--ui-control-radius-md,var(--ui-radius-md))] px-[calc(var(--ui-field-sm-inset)+var(--ui-field-shape-inset,0px))] has-[>button:last-child]:pe-[var(--ui-field-shape-end-sm,var(--ui-field-sm-inset))] has-[>[data-slot=button]:last-child]:rounded-[min(calc(var(--ui-control-radius-sm,var(--ui-radius-sm))+(var(--ui-field-sm-height)-var(--ui-control-sm-height))/2),var(--ui-radius-full))] has-[>[data-slot=button]:last-child]:pe-[calc((var(--ui-field-sm-height)-var(--ui-control-sm-height))/2-var(--ui-stroke-hairline))]",
  md: "rounded-[var(--ui-control-radius-md,var(--ui-radius-md))] px-[calc(var(--ui-field-md-inset)+var(--ui-field-shape-inset,0px))] has-[>button:last-child]:pe-[var(--ui-field-shape-end-md,var(--ui-field-md-inset))] has-[>[data-slot=button]:last-child]:rounded-[min(calc(var(--ui-control-radius-sm,var(--ui-radius-sm))+(var(--ui-field-md-height)-var(--ui-control-sm-height))/2),var(--ui-radius-full))] has-[>[data-slot=button]:last-child]:pe-[calc((var(--ui-field-md-height)-var(--ui-control-sm-height))/2-var(--ui-stroke-hairline))]",
  lg: "rounded-[var(--ui-control-radius-md,var(--ui-radius-md))] px-[calc(var(--ui-field-lg-inset)+var(--ui-field-shape-inset,0px))] has-[>button:last-child]:pe-[var(--ui-field-shape-end-lg,var(--ui-field-lg-inset))] has-[>[data-slot=button]:last-child]:rounded-[min(calc(var(--ui-control-radius-md,var(--ui-radius-md))+(var(--ui-field-lg-height)-var(--ui-control-md-height))/2),var(--ui-radius-full))] has-[>[data-slot=button]:last-child]:pe-[calc((var(--ui-field-lg-height)-var(--ui-control-md-height))/2-var(--ui-stroke-hairline))]",
} as const satisfies Record<InputSize, string>;

interface InputBaseProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "disabled" | "size" | "required"> {
  /**
   * The text after every edit, the shape Select, Combobox and DatePicker use
   * (#98). The native `onChange` still fires with the event; pass either.
   */
  onValueChange?: (value: string) => void;
  /**
   * Required — every input has a label (CONVENTIONS §10). Use `isLabelHidden`
   * when the design shows none; a placeholder is not a label, because it
   * disappears the moment the user types.
   */
  label: string;
  /** Renders the label visually hidden rather than omitting it. */
  isLabelHidden?: boolean;
  size?: InputSize;
  /**
   * Omitted follows the brand (soft in theme zero). `full` is the capsule a search
   * field draws, with its inline padding widened so the text clears the
   * curve. A round submit goes in `iconEnd` — see INSET for the pairing.
   */
  shape?: InputShape;
  /**
   * WHICH GROUND the field is cut from (ADR 0017). A field is a well, and a
   * well means nothing on its own — it means something against its floor.
   *
   * `page` is a field on the document: flush with it, identified by its
   * hairline. `chrome` is a field inside an inspector, an island or a sheet,
   * where the floor is `bg-elevated` and the field is genuinely recessed.
   *
   * It selects the enabled AND disabled fills together, as a PAIR, which is
   * the point: the page's disabled fill and chrome's enabled fill are the same
   * colour, so picking them independently is how a recessed field ends up
   * drawn as an unavailable one. The component cannot infer this — a panel
   * knows it is a panel and an input does not — so it is a prop rather than
   * something clever with inheritance, which a portalled surface would break.
   */
  surface?: InputSurface;
  isDisabled?: boolean;
  isRequired?: boolean;
  /**
   * Marks the field invalid. `errorText` implies this, so it is only needed
   * for a field whose error is reported somewhere else (a form-level summary).
   */
  isInvalid?: boolean;
  /** Persistent guidance. Stays visible alongside an error. */
  helperText?: string;
  /** The error message. Its presence makes the field invalid. */
  errorText?: string;
  /** Slot: leading adornment. Never wrapped (CONVENTIONS §3). */
  icon?: ReactElement;
  /**
   * Slot: trailing adornment — a reveal toggle, a unit, a clear button, or a
   * round submit on a `full` field (an icon-only `Button shape="full"`).
   */
  iconEnd?: ReactElement;
}

export type InputProps = InputBaseProps & OwnedSlot;

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    label,
    isLabelHidden = false,
    size = "lg",
    shape,
    surface = "page",
    isDisabled = false,
    isRequired = false,
    isInvalid = false,
    helperText,
    errorText,
    icon,
    iconEnd,
    className,
    id,
    "aria-describedby": consumerDescribedBy,
    onChange,
    onValueChange,
    ...rest
  },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const helperId = `${inputId}-helper`;
  const errorId = `${inputId}-error`;

  // An error message present without aria-invalid is a field that looks wrong
  // and announces fine — so the message drives the state rather than trusting
  // callers to keep two props in sync.
  const invalid = isInvalid || Boolean(errorText);
  // The label, helper and error follow the control's own inline padding:
  // a given shape picks its map, and no shape follows the brand's.
  const lane = fieldLane(size, shape ?? "themed");

  // Both are announced when both exist: an error rarely makes the guidance
  // irrelevant, and dropping it mid-correction is exactly when it is needed.
  const describedBy =
    [errorText ? errorId : null, helperText ? helperId : null, consumerDescribedBy]
      .filter(Boolean)
      .join(" ") || undefined;

  return (
    // `className` lands on the outermost node (CONVENTIONS §5), not on the
    // control: `<Input className="w-64" />` should size the whole field, and
    // the control's `w-full` follows it. Reaching a specific part from outside
    // is what the `data-slot` attributes are for.
    //
    // No gap on the root: a gap cannot fold, so a message arriving or leaving
    // would add or remove 8px in one frame while Presence eased the rest of
    // its row. The control and each message carry their own 8px instead.
    <div data-slot="field" className={cn("flex flex-col", className)}>
      <label
        data-slot="label"
        htmlFor={inputId}
        className={cn(
          "text-field-label font-body text-ink-secondary",
          // Visually hidden, not `hidden` — the label must still reach the
          // accessibility tree and still be clickable as a target. Otherwise
          // on the control's text lane, so the label, the typed value and the
          // helper start at one edge (lib/field-lane). Alternatives, not
          // layers: sr-only zeroes padding that the lane would put back.
          isLabelHidden ? "sr-only" : lane,
        )}
      >
        {label}
        {isRequired && (
          <span aria-hidden="true" className="text-danger">
            {" *"}
          </span>
        )}
      </label>

      {/*
        The border lives on this wrapper, not the input, so leading/trailing
        slots sit inside one control surface. Focus is drawn here via
        focus-within — for a text field, showing focus on pointer click is
        correct, unlike a button.
      */}
      <div
        data-slot="control"
        data-size={size}
        data-shape={shape ?? "theme"}
        data-invalid={invalid || undefined}
        data-disabled={isDisabled || undefined}
        className={cn(
          // 1.5px is the sheet's hairline and it is NOT a mistake that this
          // computes to 1px in the test browser. Chromium floors a border to
          // whole DEVICE pixels: at devicePixelRatio 1, anything under 2px
          // reports 1px; at 2 (where the design was drawn, and where most
          // users are) it renders as a true 1.5. The CSS is exactly
          // `border-width: 1.5px` — verified in the compiled sheet — so there
          // is nothing to fix here, and `border-hairline.browser.test.tsx`
          // pins the platform behaviour so this is not re-investigated.
          "flex w-full shrink-0 items-center overflow-clip border-hairline",
          // Under the label only when the label is in flow: an sr-only label
          // is absolutely positioned, and never took part in the gap either.
          !isLabelHidden && "mt-sm",
          // Both icon slots at 16px, as Button sizes its own — see the note
          // there. griddy's IconBase hard-codes width/height="24", so an
          // unsized slot rendered every leading and trailing glyph oversize.
          "[&_svg]:size-4 [&_svg]:shrink-0",
          "transition-[border-color,box-shadow,background-color]", motionMicro,
          "border-edge-subtle",
          // The fill comes from the GROUND-and-state pair, never from a
          // surface role directly: `bg-sunken` used to carry disabled, which
          // made it impossible to draw a recessed field on a chrome panel
          // without it reading as unavailable (ADR 0017).
          isDisabled ? SURFACE[surface].disabled : SURFACE[surface].rest,
          // Hover is DERIVED, not drawn in the sheet: it mirrors Button's
          // secondary variant (subtle → default) so controls behave alike.
          !isDisabled && "not-has-aria-invalid:hover:border-edge-default",
          // INVALID IS READ FROM THE INPUT'S `aria-invalid`, not only from
          // the prop (#34). The input already carries it whenever the field
          // is invalid, and reading the attribute means a vanilla validation
          // script on a static page — one that sets aria-invalid with no
          // React render — paints the same edge. Focus still wins, as it did
          // over the old render-time class.
          "has-aria-invalid:not-focus-within:border-danger",
          // The visible focus indicator. Border colour alone would fail
          // SC 1.4.11 against the resting border, so the ring carries it.
          // The ring is a box-shadow, and forced-colors mode forces box-shadow
          // to `none` — so in Windows High Contrast this indicator would simply
          // not exist. The outline is the fallback; it costs nothing outside
          // forced colours, where it never applies.
          "focus-within:border-edge-focus focus-within:shadow-(--ui-focus-ring)",
          "focus-within:forced-colors:outline focus-within:forced-colors:outline-focus",
          SIZE[size],
          shape ? INSET[shape][size] : THEMED_INSET[size],
        )}
      >
        {icon}
        <input
          {...rest}
          {...(onChange || onValueChange
            ? {
                onChange: (event: ChangeEvent<HTMLInputElement>) => {
                  onChange?.(event);
                  onValueChange?.(event.currentTarget.value);
                },
              }
            : {})}
          ref={ref}
          id={inputId}
          data-slot="input"
          disabled={isDisabled}
          required={isRequired}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          className={cn(
            "min-w-0 flex-1 bg-transparent text-ink-primary placeholder:text-ink-placeholder",
            "font-body font-medium",
            // Safe here — and only here: this input never draws its own focus
            // ring, the wrapper does. `outline-none` on an element that DOES
            // own its focus ring poisons --tw-outline-style (see Button).
            "outline-none",
            "disabled:cursor-not-allowed disabled:text-ink-disabled",
          )}
        />
        {iconEnd}
      </div>

      {/*
        The message rows open and fold (ADR 0028 §6), so validation speaking
        never shoves the rest of the form. Keys are constant, so "Required"
        turning into "Too short" changes in place rather than replaying. No
        shake: a validation message is not a rejected action.

        Each row's 8px above it is a block ::before INSIDE the row, not a
        margin, so the row's rect starts at the control's bottom edge and its
        room is part of the one height that folds. It began as a workaround —
        Presence once let an arriving margin snap open — and stays because
        one property easing reads as one motion.
      */}
      <Presence kind="collapse">
        {errorText ? (
          <p key="error" data-slot="error" id={errorId} className={cn("text-caption font-body text-danger before:block before:h-sm", lane)}>
            {errorText}
          </p>
        ) : null}
        {helperText ? (
          <p key="helper" data-slot="helper" id={helperId} className={cn("text-caption font-body text-ink-muted before:block before:h-sm", lane)}>
            {helperText}
          </p>
        ) : null}
      </Presence>
    </div>
  );
});
