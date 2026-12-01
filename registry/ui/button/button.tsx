import {
  forwardRef,
  type ButtonHTMLAttributes,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
} from "react";
import { useRender } from "@base-ui/react/use-render";

import { cn } from "@/lib/cn";
import { motionMicro } from "@/lib/motion";

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger" | "inverse";
export type ButtonSize = "lg" | "md" | "sm";
/**
 * Theme zero defaults to soft. Omitted shape follows the brand controlShape;
 * explicit soft/full always wins.
 *
 * It shipped the other way round — pill by default, soft opt-in — and that one
 * inversion is why Header, Sheet and Calendar all appeared to need a button
 * "nobody had defined": every Button placed anywhere came out a pill, so the
 * soft control the design actually draws looked like an invention each time.
 */
export type ButtonShape = "soft" | "full";

/**
 * Geometry per size, transcribed from the approved design.
 *
 * The resting ring is an *inset* ring rather than a border: the design draws it
 * as an outline (outside the box), so a real border would add 3px to a 44px
 * button. Inset costs no layout and leaves `outline` free for focus, which is
 * where it belongs — an outline survives forced-colors mode, a box-shadow does
 * not.
 */
const SIZE = {
  // px-lg, not px-xl: three of the four large buttons in the sheet draw
  // `paddingInline: space-lg` and only Ghost draws xl, which is a slip.
  // ring-hairline at EVERY size — the sheet's outline is 1.5 throughout, and
  // md/sm shipped at ring-1.
  // The explicit block size is intentional. Padding plus line-height produced
  // 40/28/20px controls even though the documented and drawn contract is
  // 44/32/24px. Keep padding for label geometry; own the hit area directly.
  lg: "h-control-lg gap-sm py-md px-control-inset-lg text-button-lg ring-hairline",
  md: "h-control-md gap-sm py-sm px-control-inset-md text-button-sm ring-hairline",
  sm: "h-control-sm gap-xs py-xs px-control-inset-sm text-button-sm ring-hairline",
} as const satisfies Record<ButtonSize, string>;

/**
 * The soft radius SCALES with the size: 4px at small, 8px above it.
 *
 * Both values are drawn — `radius-sm` in the sheet's own "Small Rounded"
 * column, `radius-md` at 32px in Header, Sheet and Calendar. Only large is
 * derived, and it follows medium rather than inventing a third step.
 */
const SOFT_RADIUS = {
  lg: "rounded-md",
  md: "rounded-md",
  sm: "rounded-sm",
} as const satisfies Record<ButtonSize, string>;

/**
 * The default corners, with `shape` omitted: the brand's control radius
 * (`controlShape` in the seed; soft in theme zero, 999px under a pill brand),
 * falling back to the soft steps. A record rather than a ternary so the
 * agent context reads it per size, as it reads SIZE.
 */
const BRAND_RADIUS = {
  lg: "rounded-[var(--ui-control-radius-md,var(--ui-radius-md))]",
  md: "rounded-[var(--ui-control-radius-md,var(--ui-radius-md))]",
  sm: "rounded-[var(--ui-control-radius-sm,var(--ui-radius-sm))]",
} as const satisfies Record<ButtonSize, string>;

/** Icon-only buttons are square at the size's own height, so a row of mixed
 *  buttons keeps one baseline. All three clear the 24px WCAG 2.5.8 floor. */
const ICON_SIZE = {
  lg: "size-control-lg p-0 gap-0 ring-hairline",
  md: "size-control-md p-0 gap-0 ring-hairline",
  sm: "size-control-sm p-0 gap-0 ring-hairline",
} as const satisfies Record<ButtonSize, string>;

/**
 * STATE GATING IS AN ATTRIBUTE, NOT `:enabled` (#31).
 *
 * Hover and press used to be gated behind `enabled:`. `:enabled` only matches
 * form controls, so the moment a Button rendered as an `<a>` — every
 * marketing CTA is navigation — those classes matched nothing and the control
 * had no hover at all. It looked dead, and failed silently. Button now stamps
 * `data-disabled` when `isDisabled` is set, on whatever element it renders,
 * and every state hangs off that: `not-data-disabled:hover:…` for the live
 * states, `data-disabled:…` for the flattened one. Same specificity as the
 * pseudo-classes they replace, so ordering is unchanged.
 */

/**
 * Variants. Hover and active are the designed states, not tints of rest:
 * `secondary` gains presence from BOTH sides — its ink darkens
 * (muted → secondary) as its ring strengthens (subtle → default).
 *
 * PRESSED PAINTS NO NEW FILL on the three edge-on-nothing types. The sheet
 * draws eleven button frames — five variants, their five hovers, and disabled —
 * and no pressed row at all, so every active treatment here is derived. What
 * the derivation reached for was `--ui-bg-active` (#DAD4CE), a value that
 * appears ZERO times in the whole Button artboard: an edge-only control grew a
 * neutral chip under the pointer, heavier than any fill the design draws for a
 * button.
 *
 * Press instead firms the channels each type already uses — the ring, the ink —
 * and keeps whatever hover painted. A pointer press is necessarily also a
 * hover, so `:hover`'s fill is already applied and `:active` adding a second,
 * darker one is what produced the chip. The ink step is not decoration: §8
 * requires a static cue beside the press-scale, and without it press would be
 * motion alone.
 */
const VARIANT = {
  primary:
    "bg-accent ring-accent text-ink-on-accent not-data-disabled:hover:bg-accent-hover not-data-disabled:hover:ring-accent-hover not-data-disabled:active:bg-accent-active not-data-disabled:active:ring-accent-active",
  secondary:
    "ring-edge-subtle text-ink-muted not-data-disabled:hover:ring-edge-default not-data-disabled:hover:text-ink-secondary not-data-disabled:active:ring-edge-strong not-data-disabled:active:text-ink-primary",
  // A CONFORMANT edge, which is the whole reason this type exists next to
  // secondary. DERIVED — the sheet draws no Outline row — and the first
  // attempt used border-default, which measures 2.14:1 against the page and
  // fails the 3:1 SC 1.4.11 asks of a control boundary. border-control is the
  // step ADR 0010 defines for exactly this: an edge something depends on
  // being able to identify. secondary keeps the quiet hairline.
  outline:
    "ring-edge-control text-ink-secondary not-data-disabled:hover:ring-edge-strong not-data-disabled:active:text-ink-primary",
  // The hover is the sheet's bg-elevated — drawn on the PAGE. On a surface that
  // already paints bg-elevated (a Chat Tasks card, the run dock, a lane pill,
  // a popover panel) that fill is the card's own colour and the hover
  // vanished, so inside one the ghost steps to bg-hover, the next rung of the
  // interaction ramp; the token test holds that rung past elevated in every
  // seed and both schemes. The surface declares its ground by PAINTING it —
  // no prop, no call-site override.
  ghost:
    "ring-transparent text-ink-secondary not-data-disabled:hover:bg-elevated in-[.bg-elevated]:not-data-disabled:hover:bg-hover not-data-disabled:active:text-ink-primary",
  danger:
    "bg-danger-subtle ring-danger-border text-ink-on-danger-subtle not-data-disabled:hover:bg-danger-subtle-hover",
  // ON --ui-bg-inverse ONLY (#36; Paper, Components - Handoff, "Inverse
  // grounds"). An edge on nothing, like outline, inked in the band's own
  // ink: the page inks outline and ghost carry vanish on the dark band. The
  // ring is --ui-text-inverse (15.53:1 in both schemes, a conformant control edge); hover and
  // press fill the band's own -hover and -active steps. Inverse flips light
  // in the dark scheme and this follows it — it is NOT the variant for
  // media grounds, which do not flip.
  //
  // FOCUS TAKES THE BAND'S INK TOO (closed 2026-11-03). The library's focus
  // colour is drawn for the PAGE: on the inverse band it measured 2.88:1 in
  // light and 1.37:1 in dark (blue-80 on the paper band), so a focused
  // inverse button had no visible ring in dark. --ui-text-inverse is
  // 15.53:1 against the band in both schemes and needs no new token.
  inverse:
    "ring-ink-inverse text-ink-inverse not-data-disabled:hover:bg-inverse-hover not-data-disabled:active:bg-inverse-active focus-visible:outline-ink-inverse",
} as const satisfies Record<ButtonVariant, string>;

/**
 * Disabled, PER VARIANT. The sheet's Disabled frame fills with --ui-neutral-95
 * and rings itself with that same value, so a filled or edged control reads as
 * flattened rather than as a filled chip. It shipped as `bg-sunken`
 * (neutral-90) with a subtle edge — one step darker than drawn, and the same
 * off-by-one ghost's hover had. This is the state seen most: a form disables
 * its secondary actions while it submits, so a whole column goes grey at once.
 *
 * GHOST IS THE EXCEPTION (#27). It has no fill and no ring at rest, so the one
 * shared chip turned it into a grey slab the moment it disabled — the heaviest
 * thing in a row of quiet actions, for an action that is UNAVAILABLE. A ghost
 * keeps its absence of chrome and takes only the disabled ink; its ring stays
 * the `ring-transparent` it rests with.
 */
const DISABLED_CHIP = "data-disabled:bg-elevated data-disabled:text-ink-disabled data-disabled:ring-elevated";
const DISABLED = {
  primary: DISABLED_CHIP,
  secondary: DISABLED_CHIP,
  outline: DISABLED_CHIP,
  ghost: "data-disabled:text-ink-disabled",
  danger: DISABLED_CHIP,
  // The page's disabled chip is a light slab on the dark band. Inverse keeps
  // its shape and steps ring and label to the band's muted ink.
  inverse: "data-disabled:ring-ink-inverse-muted data-disabled:text-ink-inverse-muted",
} as const satisfies Record<ButtonVariant, string>;

interface ButtonBaseProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "disabled" | "aria-busy"> {
  /**
   * A composed component may give the atom its higher-level part name, as
   * CardSorting does for its handle. State and ARIA contracts remain owned by
   * Button; this one structural attribute is an explicit composition seam.
   */
  "data-slot"?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  /**
   * Omitted follows the brand (soft in theme zero). `full` is the fully rounded form
   * the sheet labels "Rounded Full".
   */
  shape?: ButtonShape;
  /** Non-interactive and out of the tab order. Distinct from `isBusy`. */
  isDisabled?: boolean;
  /**
   * BUSY SWALLOWS ACTIVATION. Keeps focus and its place in the tab order, but
   * a click, Enter or Space does nothing: `onClick` is not called and a
   * `type="submit"` button does not submit its form — including the implicit
   * submission Enter triggers from a text field. That makes `isBusy` the
   * double-submit guard on its own; it needs no `isDisabled` beside it.
   *
   * It is still NOT `isDisabled`: no disabled styling, and it does not leave
   * the tab order, because a control that disappears mid-submit strands the
   * keyboard user who was standing on it (CONVENTIONS §4). Announced with
   * `aria-busy` and `aria-disabled`.
   */
  isBusy?: boolean;
  /** Stretches to the container — the designed full-width action. */
  isFullWidth?: boolean;
  /** Opt out of press feedback where even 4% of scale reads as noise. */
  staticTap?: boolean;
  /** Slot: rendered before the label. Never wrapped (CONVENTIONS §3). */
  icon?: ReactElement;
  /** Slot: rendered after the label. Chevrons, external-link marks. */
  iconEnd?: ReactElement;
  /**
   * Slot: renders as this element instead of a `<button>` — pass
   * `render={<a href="/contact" />}` or `render={<Link href="/contact" />}`
   * for a call to action that navigates. Passed through, never wrapped (§3):
   * the button's classes, data attributes and handlers merge onto it.
   *
   * On a rendered element `type` is not set, and `isDisabled` cannot use the
   * native attribute (an `<a>` has none), so it becomes `aria-disabled`,
   * leaves the tab order and swallows the click instead.
   */
  render?: ReactElement;
}

/**
 * An icon-only button MUST carry an accessible name. Making that a type error
 * rather than a lint rule or a doc note is the cheapest place to catch it —
 * the failure is invisible in every visual check and total for a screen-reader
 * user. A typed API beats a documented one, because a doc is advisory and a
 * type is not.
 */
interface IconOnlyProps {
  isIconOnly: true;
  "aria-label": string;
  children?: never;
}

interface LabelledProps {
  isIconOnly?: false;
  children: ReactNode;
}

export type ButtonProps = ButtonBaseProps & (IconOnlyProps | LabelledProps);

export interface ButtonClassNameOptions {
  variant?: ButtonVariant | undefined;
  size?: ButtonSize | undefined;
  shape?: ButtonShape | undefined;
  isIconOnly?: boolean | undefined;
  isFullWidth?: boolean | undefined;
  isBusy?: boolean | undefined;
  isDisabled?: boolean | undefined;
  staticTap?: boolean | undefined;
  className?: string | undefined;
}

/**
 * The class recipe Button renders with, for markup React does not own — an
 * `<a>` in an `.astro` or server template (#31). Pair it with the attributes
 * the states hang off: `data-disabled` for a disabled control (and
 * `aria-disabled` on an anchor), and size the icon with an `<svg>` child.
 * Inside React, prefer `<Button render={…}>`, which sets those for you.
 */
export function buttonClassName({
  variant = "primary",
  size = "md",
  shape,
  isIconOnly = false,
  isFullWidth = false,
  isBusy = false,
  isDisabled = false,
  staticTap = false,
  className,
}: ButtonClassNameOptions = {}): string {
  return cn(
    // no-underline: a rendered `<a>` (#31) must not wear the UA link rule.
    "inline-flex shrink-0 items-center justify-center appearance-none ring-inset no-underline",
    "font-body font-bold leading-flat tracking-tight whitespace-nowrap",
    // The icon slot is SIZED, at 16px for every button size — which is what
    // the sheet draws at all four (a 44px lg button and a 24px sm button
    // both carry a 16px glyph). Without this the slot inherits whatever the
    // icon library defaults to: griddy's IconBase sets width/height="24" as
    // attributes, so every icon rendered 50% oversize, and at sm a 24px
    // glyph exactly filled the 24px button. A CSS rule beats a presentation
    // attribute, which is why one class is enough.
    "[&_svg]:size-4 [&_svg]:shrink-0",
    // A <button> has NO pointer cursor by default — the UA default is the
    // arrow, and Tailwind's preflight does not add one. Verified in a real
    // browser: without this the computed cursor is `default`. The pointer
    // is the only pre-click signal that a thing is clickable, so it is
    // part of the contract, not decoration.
    //
    // BUSY shows `progress`: the pointer would promise a click that is
    // now swallowed, and not-allowed is disabled's signal, which busy
    // deliberately is not. `progress` is the platform's own "working, you
    // can still interact with the page" cursor. Disabled still wins.
    isBusy && !isDisabled ? "cursor-progress" : "cursor-pointer data-disabled:cursor-not-allowed",
    // Enumerated properties, never `all` (CONVENTIONS §8). Scale is left
    // out deliberately: press feedback should snap, not ease.
    // Custom properties use the PARENS syntax — `duration-(--x)` compiles
    // to var(--x); the bracket form emits the bare property name, which is
    // invalid CSS and silently zeroes the transition.
    "transition-[background-color,box-shadow,color]", motionMicro,
    // Focus lives on the outline layer so it can never be confused with a
    // variant's resting ring, and no variant can suppress it. There is
    // deliberately NO `outline-none` base: it poisons `--tw-outline-style`
    // with `none`, which `focus-visible:outline-focus` then inherits — a
    // 2px-wide ring drawn in style:none, i.e. an invisible focus
    // indicator at a perfect contrast ratio. The UA outline needs no
    // suppressing: ours overrides it whenever :focus-visible matches.
    "focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-edge-focus",
    // No press-scale while busy: pressing a busy button activates nothing,
    // and motion that acknowledges a press nobody acted on is a false cue.
    // Kept at every motion level, reduced and off included (ADR 0028 §1):
    // scale is not in the transition list, so the press is an instant snap
    // tied to the reader's own finger, not movement. staticTap opts out.
    !staticTap && !isBusy && "not-data-disabled:active:scale-(--ui-press-scale)",
    shape === "full" ? "rounded-full" : shape === "soft" ? SOFT_RADIUS[size] : BRAND_RADIUS[size],
    isIconOnly ? ICON_SIZE[size] : SIZE[size],
    VARIANT[variant],
    isFullWidth && "w-full",
    // Last, so it wins over every variant's colours by order rather than
    // by specificity arithmetic.
    //
    // Deliberately NOT `pointer-events-none`: the native `disabled`
    // attribute already blocks activation and removes the control from the
    // tab order, so suppressing pointer events adds nothing except making
    // the button unhoverable — which kills the tooltip that would explain
    // WHY it is disabled. Hover states are gated with `not-data-disabled:` instead.
    // The treatment is per variant — see DISABLED for why ghost differs.
    DISABLED[variant],
    className,
  );
}

export const Button = forwardRef<HTMLElement, ButtonProps>(function Button(props, ref) {
  const {
    variant = "primary",
    size = "md",
    shape,
    isDisabled = false,
    isBusy = false,
    isFullWidth = false,
    staticTap = false,
    isIconOnly = false,
    icon,
    iconEnd,
    className,
    children,
    type = "button",
    "data-slot": dataSlot = "button",
    onClick,
    render,
    ...rest
  } = props;
  const isNative = render === undefined;

  // A busy button is still focusable but not ACTIVATABLE (#8). This is a
  // safety invariant, not optional behaviour, so it is an unconditional
  // wrapper rather than `composeEventHandlers` (CONVENTIONS §5): nothing a
  // consumer does can re-enable activation mid-flight.
  //
  // Cancelling the click is the whole mechanism, and it reaches further than
  // `onClick`. A submit button's activation behaviour runs only if its click
  // event is not cancelled, and implicit submission — Enter in a text field —
  // works by firing a synthetic click at the form's default button. So the one
  // `preventDefault()` refuses the pointer, Enter and Space on the button, and
  // Enter from any field whose default button this is. The native way to
  // refuse implicit submission is `disabled` on the default button; this gets
  // the same result while keeping focus.
  //
  // A DISABLED RENDERED ELEMENT takes the same path: an `<a>` has no
  // `disabled` attribute, so cancelling the click is what stops it navigating.
  const handleClick =
    isBusy || (!isNative && isDisabled)
      ? (event: MouseEvent<HTMLButtonElement>) => {
          event.preventDefault();
        }
      : onClick;

  const content = (
    <>
      {/*
        A spinner REPLACES the leading icon rather than joining it, so the
        button does not change width mid-submit and shift the layout under a
        pointer that is still on it. Both are 16px, so the swap is silent.

        DERIVED — the sheet draws no busy state. `isBusy` shipped as a prop
        that set `aria-busy` and nothing else, which is worse than not having
        it: a sighted user got no signal at all while a screen-reader user was
        told the control was busy.
      */}
      {isBusy ? <Spinner /> : icon}
      {!isIconOnly && children}
      {iconEnd}
    </>
  );

  return useRender({
    render,
    defaultTagName: "button",
    ref,
    props: {
      ...rest,
      // `type` and `disabled` belong to <button>. On a rendered element the
      // disabled state is announced and enforced by hand instead.
      ...(isNative ? { type, disabled: isDisabled } : {}),
      ...(!isNative && isDisabled ? { "aria-disabled": true as const, tabIndex: -1 } : {}),
      "data-slot": dataSlot,
      "data-variant": variant,
      "data-size": size,
      // What every state selector hangs off — see the note above VARIANT.
      "data-disabled": isDisabled ? "" : undefined,
      onClick: handleClick,
      "aria-busy": isBusy || undefined,
      // aria-disabled, because activation is now genuinely unavailable and
      // aria-busy alone does not say so: on a button, most screen readers do
      // not announce aria-busy at all. aria-disabled is the attribute AT
      // reads as "present, focusable, cannot be activated right now" — the
      // pattern Calendar, Accordion and Menu already use for a control that
      // must stay reachable. Spread conditionally so a caller's own
      // aria-disabled survives on a button that is not busy.
      ...(isBusy ? { "aria-disabled": true as const } : {}),
      className: buttonClassName({
        variant,
        size,
        shape,
        isIconOnly,
        isFullWidth,
        isBusy,
        isDisabled,
        staticTap,
        className,
      }),
      children: content,
    },
  });
});

/**
 * The busy indicator. Ours, at the icon slot's own 16px.
 *
 * `aria-hidden` because `aria-busy` on the button already carries the meaning
 * — a screen reader announcing both would say it twice. Under
 * prefers-reduced-motion it stops spinning and stays a broken ring, which is
 * still a visible difference from the resting icon; a spinner that keeps
 * turning is exactly what that preference is asking us not to do.
 */
function Spinner() {
  return (
    <span
      aria-hidden="true"
      data-slot="button-spinner"
      className="size-4 shrink-0 animate-spin rounded-full border-thick border-current/30 border-r-current motion-reduce:animate-none"
    />
  );
}
