"use client";

import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import type { ComponentPropsWithoutRef, HTMLAttributes, ReactElement, ReactNode, RefObject } from "react";

import { cn } from "@/lib/cn";
import { motionMicro } from "@/lib/motion";

import type { OwnedSlot } from "@/lib/data-slot";
/**
 * Absorbs one impedance mismatch, in one place — see the identical note in
 * `popover.tsx`. This repo compiles with `exactOptionalPropertyTypes`; Base UI
 * declares its props the looser way, so spreading our optionals into its parts
 * fails to type-check even when every value is right at runtime. Contained to
 * the one file `check:boundaries` already isolates.
 */
const forBaseUI = <T,>(props: object) => props as T;

/**
 * The shape of Base UI's change-event details that we actually rely on,
 * restated locally. Importing its type would put a third-party type in this
 * file's signatures and is exactly what `check:boundaries` guards against.
 */
interface DismissDetails {
  reason?: string;
  cancel: () => void;
}

/**
 * Where focus lands: a ref, or a function that finds the element. `null` or
 * an empty ref keeps the default. Same shape and reasoning as Sheet's
 * `SheetFocusTarget` — restated, since each component ships on its own.
 */
export type ModalFocusTarget = RefObject<HTMLElement | null> | (() => HTMLElement | null);

/** Our target → Base UI's. A function's `null` becomes `true`: "the default". */
const toBaseFocus = (target: ModalFocusTarget) =>
  typeof target === "function" ? () => target() ?? true : target;

export type ModalSize = "md" | "lg";

/**
 * Card's unboxed inset, for the same reason Card gives: bare text flush at the
 * padding crowds a 24px corner arc, while a boxed child's own edge already
 * reads as an edge. Title and Description carry it; the Footer's buttons and
 * any field in the body are boxed, so they sit flush at `p-lg`.
 */
const UNBOXED_INSET = "px-sm";

/**
 * Widths, not heights: a modal grows with its content and scrolls if it must.
 *
 * These were `max-w-md` and `max-w-xl`, which LOOK like Tailwind's container
 * scale and are not: v4 falls back to `--spacing-*` when no `--container-*`
 * exists, so they compiled to 12px and 24px caps. `min-w-80` beat both, and
 * every modal rendered at 320px whatever its size — with valid CSS, a real
 * variable, and every gate green. `check:utilities` now refuses a bare
 * spacing step in a sizing utility.
 */
const SIZE = {
  md: "max-w-dialog-md",
  lg: "max-w-dialog-lg",
} as const satisfies Record<ModalSize, string>;

export interface ModalProps extends OwnedSlot {
  children: ReactNode;
  /** Controlled open state. Omit to let the modal own it. */
  isOpen?: boolean;
  defaultIsOpen?: boolean;
  /** Always `onOpenChange(isOpen)` — never a separate onOpen/onClose (§1). */
  onOpenChange?: (isOpen: boolean) => void;
  /**
   * Allow dismissal by Escape and by clicking the scrim. On by default,
   * because trapping someone in a dialog is a last resort — turn it off only
   * when losing the work would be worse than the friction.
   */
  isDismissable?: boolean;
}

/**
 * A dialog that takes over the page: scrim behind, focus trapped inside,
 * focus restored to the trigger on close.
 *
 * Second component on the Base UI behaviour layer (ADR 0012), and deliberately
 * the same shape as Popover — Root/Trigger/Surface/Title/Description/Close with
 * our own props on the outside and no Base UI type in any exported signature.
 * If that pattern only worked once it was not a pattern.
 *
 * Modal is ALWAYS modal: unlike Popover it does not take `isModal`, because a
 * non-modal dialog with a scrim is a popover wearing a costume.
 */
function ModalRoot({ children, isOpen, defaultIsOpen, onOpenChange, isDismissable = true }: ModalProps) {
  return (
    <BaseDialog.Root
      {...forBaseUI<ComponentPropsWithoutRef<typeof BaseDialog.Root>>({
        ...(isOpen !== undefined ? { open: isOpen } : {}),
        ...(defaultIsOpen !== undefined ? { defaultOpen: defaultIsOpen } : {}),
        onOpenChange: (open: boolean, details: DismissDetails) => {
          // There is no `dismissible` prop on Base UI's Dialog — passing one
          // was silently ignored, and Escape closed a modal that had opted
          // out. Dismissal is refused by CANCELLING the two incidental
          // reasons; an explicit Modal.Close (`close-press`) and a programmatic
          // change must still work, or the dialog becomes unclosable.
          if (
            !isDismissable &&
            !open &&
            (details?.reason === "escape-key" || details?.reason === "outside-press")
          ) {
            details.cancel();
            return;
          }
          onOpenChange?.(open);
        },
      })}
    >
      {children}
    </BaseDialog.Root>
  );
}

export interface ModalTriggerProps extends OwnedSlot {
  children?: ReactNode;
  /** Slot: the element that opens the modal. Passed through, never wrapped (§3). */
  render?: ReactElement;
  className?: string;
}

function ModalTrigger({ children, render, className }: ModalTriggerProps) {
  return (
    <BaseDialog.Trigger
      {...forBaseUI<ComponentPropsWithoutRef<typeof BaseDialog.Trigger>>({
        "data-slot": "modal-trigger",
        ...(render ? { render } : {}),
        ...(className ? { className } : {}),
      })}
    >
      {children}
    </BaseDialog.Trigger>
  );
}

export interface ModalContentProps extends Omit<HTMLAttributes<HTMLDivElement>, "title">, OwnedSlot {
  size?: ModalSize;
  /**
   * Where to portal the dialog. Defaults to `document.body`.
   *
   * Theme tokens are INHERITED custom properties, so a surface portalled to
   * the body leaves any brand scope on a wrapper and paints theme zero. Pass
   * the themed element to bring it back inside. See the fuller note in
   * `sheet.tsx` on why this is a prop and not resolved automatically.
   */
  container?: HTMLElement | null;
  /**
   * Where focus lands when the dialog OPENS. Defaults to the first tabbable
   * element inside it. A confirmation that should land on Cancel rather than
   * a destructive first action passes Cancel's ref.
   */
  initialFocus?: ModalFocusTarget;
  /**
   * Where focus goes when the dialog CLOSES. Defaults to the trigger, or the
   * element focused before it opened. Set it when that element is gone — the
   * row a delete confirmation just removed — so focus lands somewhere real.
   */
  finalFocus?: ModalFocusTarget;
}

function ModalContent({
  children,
  className,
  size = "md",
  container,
  initialFocus,
  finalFocus,
  ...rest
}: ModalContentProps) {
  return (
    <BaseDialog.Portal {...(container ? { container } : {})}>
      {/*
        The scrim is a scheme-only role: a warm 16% veil in light, a heavier
        black in dark. It had no utility until this component needed one.
      */}
      <BaseDialog.Backdrop
        data-slot="modal-scrim"
        className={cn(
          // Scrim and panel take the SAME role, so the pair moves as one and
          // nothing can ever paint between the veil and the thing it veils.
          "fixed inset-0 z-(--ui-z-modal) bg-scrim",
          "transition-opacity", motionMicro,
          "data-[starting-style]:opacity-0 data-[ending-style]:opacity-0",
        )}
      />
      <BaseDialog.Popup
        {...forBaseUI<ComponentPropsWithoutRef<typeof BaseDialog.Popup>>({
          ...rest,
          // Declared and mapped, not left to ride the spread (#28).
          ...(initialFocus ? { initialFocus: toBaseFocus(initialFocus) } : {}),
          ...(finalFocus ? { finalFocus: toBaseFocus(finalFocus) } : {}),
        })}
        data-slot="modal-content"
        data-size={size}
        className={cn(
          // --ui-z-modal, above overlay because a confirmation is raised FROM
          // a Sheet, and below dropdown because this dialog's own form holds
          // Selects — which portal to <body> and are this panel's SIBLINGS,
          // so only the scale keeps them in front. Carrying no z at all was
          // the bug: it put the whole dialog under the affix Header.
          //
          // CENTRED BY AUTO MARGINS, NOT BY A TRANSLATE. `inset-0` spans the
          // containing block, `h-fit` gives the box back its own height, and
          // `m-auto` splits what is left. It used to be
          // `top-1/2 left-1/2 -translate-1/2`, and a transform is painted
          // exactly where it lands: whenever the viewport and the dialog
          // differed in height by an odd pixel, the whole surface sat on a
          // half pixel and every 1.5px hairline in it split unevenly — the
          // outline Cancel button's bottom edge read heavier than its top.
          // A layout offset is snapped to the grid at paint; a translate is not.
          "fixed inset-0 z-(--ui-z-modal) m-auto h-fit",
          // `w-full` against the containing block, floored so it cannot collapse.
          // 100vw was wrong: a `fixed` element resolves against the nearest
          // TRANSFORMED ancestor, not the viewport, and Storybook's docs blocks
          // transform their preview — so the dialog took the width of a docs
          // cell instead of the screen.
          //
          // There is no second max-width here. A `max-w-[calc(100vw-2rem)]`
          // sat in this list and never once applied — but not for the reason
          // recorded here until 2026-09-04, which blamed tailwind-merge for
          // keeping the LAST max-width. It was keeping BOTH: `dialog-md` and
          // `dialog-lg` were unregistered in cn.ts, so the merger could not
          // classify them and stylesheet order decided. The symptom was real
          // and the mechanism was wrong, which is the worse half to get wrong
          // — it pointed the fix at ordering instead of at the merge config.
          //
          // With them registered the merge works, so a second max-width now
          // really would displace the size. `w-full` is what holds the dialog
          // inside its containing block; a viewport cap would have to be one
          // class using `min()`, not two.
          //
          // radius-lg, the hairline and shadow-md are CARD'S surface, class for
          // class (#23, the owner's redraw of the confirm dialog; the radius
          // went back from xl to lg with Card's in #40): a dialog
          // raised over cards should read as the same object as them — same
          // corner, same edge, same lift. The edge is ADR 0010's everyday
          // hairline, a boundary rather than a lift (ADR 0016 point 6), and
          // the shadow is the md step Card and Sheet already carry. The
          // browser test asserts the RELATIONSHIP to Card, so the two cannot
          // drift apart again.
          "flex w-full min-w-80 flex-col gap-2xl rounded-lg p-lg",
          SIZE[size],
          // bg-surface, not Card's bg-elevated: the scrim already separates
          // the dialog from the page, and the redraw kept the ground.
          "bg-surface border border-edge-subtle text-ink-primary shadow-md",
          // Long content scrolls inside the dialog rather than the page, which
          // would otherwise scroll behind a fixed, focus-trapped surface.
          "max-h-[calc(100vh-2rem)] overflow-y-auto",
          // `scale`, not `transform`: v4's scale-* sets the standalone `scale`
          // property, so a list naming transform transitioned nothing and the
          // dialog snapped in at full size while only opacity eased.
          "transition-[opacity,scale]", motionMicro,
          "data-[starting-style]:opacity-0 data-[ending-style]:opacity-0",
          "data-[starting-style]:scale-(--ui-enter-scale) data-[ending-style]:scale-(--ui-enter-scale)",
          className,
        )}
      >
        {children}
      </BaseDialog.Popup>
    </BaseDialog.Portal>
  );
}

export type ModalTitleProps = HTMLAttributes<HTMLHeadingElement> & OwnedSlot;

function ModalTitle({ className, ...rest }: ModalTitleProps) {
  return (
    <BaseDialog.Title
      {...forBaseUI<ComponentPropsWithoutRef<typeof BaseDialog.Title>>(rest)}
      data-slot="modal-title"
      className={cn(
        // A FIXED 16px, never a title role (#51). The title roles are fluid
        // (ADR 0009) and title-sm resolves to ~12px on a phone — smaller than
        // the 14px fields the dialog holds — while a dialog is a fixed-width
        // surface the viewport does not shrink. That is the rule
        // lib/menu-surface records for menus. body-lg is the 16px fixed role,
        // at title-sm's 600 (a declared type-role exception) so it still
        // heads the dialog, and at body-lg's own 1.55 leading: at title-sm's
        // 1.35 the footer's 1.5px button hairline painted unevenly at some
        // sub-pixel offsets (modal.visual.test.tsx). It was title-lg before
        // #23 — the loudest thing on the screen for a one-line question.
        UNBOXED_INSET,
        "text-body-lg font-body font-bold text-ink-primary",
        // The surface's own child gets a block inset of space-xs, so the
        // bare heading sits off the 16px corner arc vertically as px-sm keeps
        // it off horizontally (#51). A title inside a consumer's own header
        // row is that row's business.
        "[[data-slot=modal-content]>&]:py-xs",
        className,
      )}
    />
  );
}

export type ModalDescriptionProps = HTMLAttributes<HTMLParagraphElement> & OwnedSlot;

function ModalDescription({ className, ...rest }: ModalDescriptionProps) {
  return (
    <BaseDialog.Description
      {...forBaseUI<ComponentPropsWithoutRef<typeof BaseDialog.Description>>(rest)}
      data-slot="modal-description"
      className={cn(
        // Inset with the title so the two keep one left edge: bare text
        // inside a large radius takes the unboxed inset (CONVENTIONS §6).
        UNBOXED_INSET,
        "text-body-md font-body text-ink-secondary",
        className,
      )}
    />
  );
}

export type ModalFooterProps = HTMLAttributes<HTMLDivElement> & OwnedSlot;

/**
 * The action row. `justify-between` is the sheet's own layout — the dismissing
 * action sits left and the committing one right, so the primary action lands
 * under the thumb on a narrow screen and the two are never adjacent.
 */
function ModalFooter({ className, ...rest }: ModalFooterProps) {
  return (
    <div
      data-slot="modal-footer"
      className={cn("flex items-center justify-between gap-md", className)}
      {...rest}
    />
  );
}

export interface ModalCloseProps extends OwnedSlot {
  children?: ReactNode;
  /** Slot: the control that dismisses. Never wrapped (§3). */
  render?: ReactElement;
  className?: string;
}

function ModalClose({ children, render, className }: ModalCloseProps) {
  return (
    <BaseDialog.Close
      {...forBaseUI<ComponentPropsWithoutRef<typeof BaseDialog.Close>>({
        "data-slot": "modal-close",
        ...(render ? { render } : {}),
        ...(className ? { className } : {}),
      })}
    >
      {children}
    </BaseDialog.Close>
  );
}

export const Modal = Object.assign(ModalRoot, {
  Trigger: ModalTrigger,
  Content: ModalContent,
  /** @deprecated Renamed `Modal.Content` (#97). The alias goes in the next minor version. */
  Surface: ModalContent,
  Title: ModalTitle,
  Description: ModalDescription,
  Footer: ModalFooter,
  Close: ModalClose,
});

/** @deprecated Renamed `ModalContentProps` (#97). */
export type ModalSurfaceProps = ModalContentProps;
