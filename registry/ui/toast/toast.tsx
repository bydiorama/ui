"use client";

import { Toast as BaseToast } from "@base-ui/react/toast";
import { AlertCircle, AlertTriangle, CheckCircle, Close, InfoCircle } from "griddy-icons";
import { useMemo, type ComponentPropsWithoutRef, type HTMLAttributes, type ReactNode } from "react";

import { cn } from "@/lib/cn";
import { motionMicro, motionStandard } from "@/lib/motion";
import { Button } from "@/ui/button";
import { IconSwap } from "@/ui/icon-swap";

import type { OwnedSlot } from "@/lib/data-slot";
/**
 * Absorbs one impedance mismatch, in one place — same shim, same reasoning as
 * `popover.tsx`: this repo compiles with `exactOptionalPropertyTypes` and
 * Base UI declares its optionals the looser way.
 */
const forBaseUI = <T,>(props: object) => props as T;

/**
 * The toast vocabulary. `danger` is this library's name (shared with Banner
 * and Button, CONVENTIONS §2); Base UI's `promise()` stamps `error` on a
 * rejected toast, so the renderer treats the two as one type. `loading` is
 * what `promise()` stamps while pending.
 */
/** The status colour (#96): one name, `intent`, in Banner, Badge, Toast, Avatar and Meter. */
export type ToastIntent = "info" | "success" | "warning" | "danger" | "loading";
/** @deprecated Renamed `ToastIntent` (#96). */
export type ToastType = ToastIntent;

export interface ToastAction {
  label: string;
  /**
   * Runs on activation; the toast then dismisses itself. An action that
   * should keep the toast open is not a toast action — it is a link to a
   * surface with room for it.
   */
  onClick: () => void;
}

export interface ToastOptions {
  /** Re-adding with the same id updates the toast in place and resets its clock. */
  id?: string;
  title?: ReactNode;
  /** Carries the announcement when there is no title. */
  description?: ReactNode;
  /** The status colour and glyph. Omit for the plain, glyph-less toast. */
  intent?: ToastIntent;
  /** @deprecated Renamed `intent` (#96). The alias goes in the next minor version. */
  type?: ToastIntent;
  /** ms before auto-dismiss; 0 never auto-dismisses. Defaults to the provider's. */
  timeout?: number;
  /**
   * `low` announces politely (default); `high` announces assertively —
   * reserve it for danger.
   */
  priority?: "low" | "high";
  /** One optional action, rendered as a secondary Button. */
  action?: ToastAction;
  onClose?: () => void;
  /** After the toast is removed from the DOM, exit animation included. */
  onRemove?: () => void;
}

/**
 * Promise toasts update one toast through loading → success/danger, so the
 * per-state message cannot carry an `id` (the promise owns it) or an `action`
 * (the action auto-dismisses, which would tear down the toast the promise is
 * still updating).
 */
export type ToastPromiseMessage = string | Omit<ToastOptions, "id" | "action">;

export interface ToastPromiseOptions<Value> {
  loading: ToastPromiseMessage;
  success: ToastPromiseMessage | ((value: Value) => ToastPromiseMessage);
  error: ToastPromiseMessage | ((error: unknown) => ToastPromiseMessage);
}

export interface ToastManager {
  /** Returns the toast id, for `update`/`close`. */
  add: (options: ToastOptions) => string;
  /** Without an id, closes every toast. */
  close: (toastId?: string) => void;
  update: (toastId: string, options: Omit<ToastOptions, "id">) => void;
  /** One toast through loading → success/danger, following the promise. */
  promise: <Value>(promise: Promise<Value>, options: ToastPromiseOptions<Value>) => Promise<Value>;
}

export interface ToastProviderProps extends OwnedSlot {
  children: ReactNode;
  /**
   * Visible toasts before the oldest is hidden — kept mounted and inert at
   * opacity 0, so it can return if the stack shrinks. Base UI's default is 3,
   * which is also the sheet's.
   */
  limit?: number;
  /** Default auto-dismiss in ms (Base UI's 5000); 0 never auto-dismisses. */
  timeout?: number;
}

/**
 * Owns the queue. Wrap it around the app once, with one `Toast.Viewport`
 * inside; `useToast()` then works anywhere below it.
 */
function ToastProvider({ children, limit, timeout }: ToastProviderProps) {
  return (
    <BaseToast.Provider
      {...(limit !== undefined ? { limit } : {})}
      {...(timeout !== undefined ? { timeout } : {})}
    >
      {children}
    </BaseToast.Provider>
  );
}

/** Module counter so an action's self-dismiss can close by id without a round trip. */
let nextToastId = 0;

/**
 * Our options → Base UI's. The action becomes `actionProps` (which is what
 * screen-reader announcement reads) with dismissal composed in — pressing an
 * action that leaves the toast standing for the rest of its timeout reads as
 * the press not working.
 */
function toBaseOptions(
  options: Omit<ToastOptions, "id">,
  close: (toastId: string) => void,
  id?: string,
) {
  // Base UI keys the glyph on `type`; ours is `intent` (#96), `type` its alias.
  const { action, intent, type, ...rest } = options;
  const baseType = intent ?? type;
  return {
    ...rest,
    ...(baseType ? { type: baseType } : {}),
    ...(id !== undefined ? { id } : {}),
    ...(action && id !== undefined
      ? {
          actionProps: {
            children: action.label,
            onClick: () => {
              action.onClick();
              close(id);
            },
          },
        }
      : {}),
  };
}

function toPromiseMessage(message: ToastPromiseMessage) {
  if (typeof message === "string") return message;
  const { intent, type, ...rest } = message;
  const baseType = intent ?? type;
  return { ...rest, ...(baseType ? { type: baseType } : {}) };
}

/**
 * The manager, restated so no Base UI type reaches a consumer signature
 * (`check:boundaries`, ADR 0012). Must be called under `Toast.Provider`.
 */
export function useToast(): ToastManager {
  const manager = BaseToast.useToastManager();
  return useMemo(
    () => ({
      add: (options: ToastOptions) => {
        const { id: givenId, ...rest } = options;
        const id = givenId ?? `ui-toast-${++nextToastId}`;
        return manager.add(toBaseOptions(rest, (toastId) => manager.close(toastId), id));
      },
      close: (toastId?: string) => manager.close(toastId),
      update: (toastId: string, options: Omit<ToastOptions, "id">) =>
        manager.update(toastId, toBaseOptions(options, (t) => manager.close(t), toastId)),
      promise: <Value,>(promise: Promise<Value>, options: ToastPromiseOptions<Value>) =>
        manager.promise(promise, {
          loading: toPromiseMessage(options.loading),
          success:
            typeof options.success === "function"
              ? (value: Value) => toPromiseMessage((options.success as (v: Value) => ToastPromiseMessage)(value))
              : toPromiseMessage(options.success),
          error:
            typeof options.error === "function"
              ? (error: unknown) => toPromiseMessage((options.error as (e: unknown) => ToastPromiseMessage)(error))
              : toPromiseMessage(options.error),
        }),
    }),
    [manager],
  );
}

export interface ToastViewportProps extends Omit<HTMLAttributes<HTMLDivElement>, "children">, OwnedSlot {
  /**
   * Accessible name of the notifications landmark — the region F6 jumps to.
   * A string prop, not a default, because every user-visible string is one
   * (CONVENTIONS §9). Usually "Notifications".
   */
  label: string;
  /** Accessible name of every toast's close button. Usually "Dismiss". */
  dismissLabel: string;
  /**
   * Where to portal the viewport. Defaults to `document.body`. Theme tokens
   * are INHERITED custom properties, so a viewport portalled to the body
   * leaves any brand scope on a wrapper and paints theme zero — pass the
   * themed element to bring it back inside (same note as popover.tsx).
   */
  container?: HTMLElement | null;
}

/**
 * The viewport plus every toast in it. The per-toast anatomy is deliberately
 * NOT public API: a toast's content is data handed to `useToast()`, and the
 * twelve call sites this component was measured against all want exactly
 * that. Composing custom toast internals is a design gap to raise, not a
 * render prop to add.
 */
function ToastViewport({ label, dismissLabel, container, className, ...rest }: ToastViewportProps) {
  return (
    <BaseToast.Portal {...(container ? { container } : {})}>
      <BaseToast.Viewport
        {...forBaseUI<ComponentPropsWithoutRef<typeof BaseToast.Viewport>>(rest)}
        aria-label={label}
        data-slot="toast-viewport"
        className={cn(
          // Bottom-right, inset space-xl; the sheet's 416 column is
          // dialog-width-md, shrinking on narrow viewports to 100vw minus
          // space-lg each side.
          "fixed right-xl bottom-xl z-(--ui-z-toast) w-dialog-md max-w-[calc(100vw-(2*var(--ui-space-lg)))]",
          className,
        )}
      >
        <ToastList dismissLabel={dismissLabel} />
      </BaseToast.Viewport>
    </BaseToast.Portal>
  );
}

/**
 * The glyph is the ONLY thing intent changes — the surface never tints.
 *
 * Every typed toast renders all five, stacked in one IconSwap, so an
 * `update()` or a settling `promise()` reads as ONE glyph changing rather than
 * a slot repainting. The ink sits on each glyph, not on the slot: a glyph
 * fading out keeps its own colour instead of flashing to the arriving one's.
 * Hoisted, so the record is the same object on every render.
 */
const TOAST_GLYPHS = {
  info: <InfoCircle size={16} className="text-info" />,
  success: <CheckCircle size={16} className="text-success" />,
  warning: <AlertTriangle size={16} className="text-warning" />,
  danger: <AlertCircle size={16} className="text-danger" />,
  // Button's busy spinner, border-drawn so it inherits the ink. It spins only
  // while its glyph is SHOWN and only at `full` — a spinner that never ends
  // is a loop, which `reduced` stops (ADR 0028), and a hidden one turning at
  // opacity 0 is work nobody sees.
  loading: (
    <span
      data-slot="toast-spinner"
      className="size-4 shrink-0 rounded-full border-thick border-current/30 border-r-current text-ink-muted in-data-[state=shown]:motion-safe:animate-spin"
    />
  ),
} as const satisfies Record<ToastIntent, ReactNode>;

function ToastList({ dismissLabel }: { dismissLabel: string }) {
  const { toasts } = BaseToast.useToastManager();
  return toasts.map((toast) => (
    <ToastRoot key={toast.id} toast={toast} dismissLabel={dismissLabel} />
  ));
}

function ToastRoot({
  toast,
  dismissLabel,
}: {
  toast: ReturnType<typeof BaseToast.useToastManager>["toasts"][number];
  dismissLabel: string;
}) {
  // `promise()` stamps `error`; this library's name for that intent is danger.
  const type = (toast.type === "error" ? "danger" : toast.type) as ToastIntent | undefined;

  return (
    <BaseToast.Root
      toast={toast}
      data-slot="toast"
      className={cn(
        // The stack math, from the sheet: each toast behind the front one
        // peeks space-sm above it, scaled 5% per index, clamped to the
        // frontmost height while collapsed. All of it runs on Base UI's
        // measured vars (--toast-index, --toast-height, …).
        "[--peek:var(--ui-space-sm)]",
        "[--gap:var(--ui-space-md)]",
        "[--scale:calc(max(0,1-(var(--toast-index)*0.05)))]",
        "[--shrink:calc(1-var(--scale))]",
        "[--height:var(--toast-frontmost-height,var(--toast-height))]",
        "[--offset-y:calc((var(--toast-offset-y)*-1)-(var(--toast-index)*var(--gap))+var(--toast-swipe-movement-y))]",
        // Newest at the bottom; index 0 is frontmost.
        "absolute right-0 bottom-0 w-full origin-bottom select-none",
        // STACK-LOCAL, not a scale value. The viewport above sets
        // z-(--ui-z-toast) and so opens a stacking context; these row indices
        // only order rows against each other INSIDE it and are invisible to
        // the ladder. It read `calc(1000 - …)` — the exact number
        // --ui-z-dropdown carried at the time — which invited precisely the
        // wrong reading, so it is rebased onto a number that matches no rung.
        //
        // 50 rather than something smaller because `limit` is the CALLER's
        // and this component sets no cap: at a base of 10 an eleventh row
        // computes a negative z, which stops meaning "further back" and
        // starts meaning "behind the viewport's own box". 50 is more rows
        // than anyone will stack and still nowhere near a role.
        "z-[calc(50-var(--toast-index))]",
        // The surface: the Popover panel's recipe on radius-lg. bg-elevated
        // sits BELOW the dark page ground, so the hairline and shadow-lg
        // carry the boundary there (ADR 0010; the sheet's Dark section).
        "rounded-lg border border-edge-subtle bg-elevated text-ink-primary shadow-lg",
        // Collapsed geometry. Height is the frontmost toast's; toasts behind
        // scale down around the bottom edge and peek out above.
        "h-(--height) scale-(--scale)",
        "translate-x-(--toast-swipe-movement-x)",
        "translate-y-[calc(var(--toast-swipe-movement-y)-(var(--toast-index)*var(--peek))-(var(--shrink)*var(--height)))]",
        // Expanded: full height, real gaps, no scale.
        "data-[expanded]:h-(--toast-height) data-[expanded]:scale-100",
        "data-[expanded]:translate-y-(--offset-y)",
        // Enter from below; exit the same way unless a swipe chose an axis.
        // The `not-` guard keeps the two ending transforms mutually exclusive
        // by construction rather than by stylesheet order. Every offset the
        // toast travels on its own is times `--ui-motion-travel`; the swipe
        // the user made is not, because they moved it (ADR 0028). With no
        // travel it fades in, as it already fades out.
        "data-[starting-style]:translate-y-[calc(150%*var(--ui-motion-travel))]",
        "data-[starting-style]:opacity-(--ui-motion-travel)",
        "data-[ending-style]:not-data-[swipe-direction]:translate-y-[calc(150%*var(--ui-motion-travel))]",
        "data-[ending-style]:data-[swipe-direction=down]:translate-y-[calc(var(--toast-swipe-movement-y)+150%*var(--ui-motion-travel))]",
        "data-[ending-style]:data-[swipe-direction=right]:translate-x-[calc(var(--toast-swipe-movement-x)+150%*var(--ui-motion-travel))]",
        "data-[ending-style]:opacity-0",
        "data-[limited]:opacity-0",
        // Split timings, longhand: the sheet runs transforms on the spring
        // pair (duration-enter), opacity on duration-slow, and the stack's
        // height settle on duration-fast. Longhand properties rather than
        // `transition-[…]` so the per-property lists cannot be reordered
        // against a shorthand's defaults.
        "[transition-property:translate,scale,opacity,height]",
        "[transition-duration:var(--ui-duration-enter),var(--ui-duration-enter),var(--ui-duration-slow),var(--ui-duration-fast)]",
        "[transition-timing-function:var(--ui-ease-spring),var(--ui-ease-spring),var(--ui-ease-out),var(--ui-ease-out)]",
        // Bridges the expanded gap so the pointer can travel between toasts
        // without the stack collapsing under it.
        "after:absolute after:top-full after:left-0 after:h-[calc(var(--gap)+1px)] after:w-full after:content-['']",
        // F6 lands here. Outline, not box-shadow, so it survives forced
        // colors — Button's rule.
        "focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-edge-focus",
      )}
    >
      <BaseToast.Content
        data-slot="toast-content"
        className={cn(
          "flex items-center gap-md overflow-hidden p-lg",
          // Content behind the frontmost toast is hidden while collapsed and
          // cross-fades back in when the viewport expands.
          "transition-opacity", motionStandard,
          "data-[behind]:opacity-0 data-[expanded]:opacity-100",
        )}
      >
        {type ? (
          <span
            data-slot="toast-icon"
            aria-hidden="true"
            className={cn(
              // The slot is one title line tall (h-lh at the title's own type
              // settings), so the glyph centres on the first line however far
              // the description wraps.
              "flex w-4 shrink-0 items-center justify-center self-start",
              "h-[1lh] text-body-lg",
              "[&_svg]:size-4 [&_svg]:shrink-0",
            )}
          >
            <IconSwap icons={TOAST_GLYPHS} show={type} />
          </span>
        ) : null}
        <div data-slot="toast-text" className="flex min-w-0 flex-1 flex-col gap-xs">
          {toast.title != null ? (
            <BaseToast.Title
              data-slot="toast-title"
              // body-lg, not title-sm: the title roles are fluid (clamp on
              // vw) and this is a fixed 416px surface that does not follow
              // the viewport — title-sm would render below the sheet's 16px
              // exactly where the sheet draws it. The browser test asserts
              // the computed 16px, which is the only thing telling them apart.
              className="text-body-lg font-body text-ink-primary"
            />
          ) : null}
          {toast.description != null ? (
            <BaseToast.Description
              data-slot="toast-description"
              className="text-body-sm font-body text-ink-muted"
            />
          ) : null}
        </div>
        {toast.actionProps ? (
          <BaseToast.Action
            data-slot="toast-action"
            render={
              <Button variant="secondary" size="md">
                {toast.actionProps.children}
              </Button>
            }
          />
        ) : null}
        <BaseToast.Close
          data-slot="toast-close"
          aria-label={dismissLabel}
          className={cn(
            // Banner's dismiss recipe: a 24px hit area (SC 2.5.8 floor)
            // around a 16px glyph held at full ink strength — dimming it
            // measured under the 3:1 non-text floor there, so hover tints
            // the ground with currentColor instead of touching the glyph.
            // Not Button ghost: ghost's hover fill IS bg-elevated, which is
            // this surface, so its hover state would be invisible here.
            "flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-sm",
            "text-ink-muted [&_svg]:size-4 [&_svg]:shrink-0",
            "transition-[background-color]", motionMicro,
            "hover:bg-current/10",
            "focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-edge-focus",
          )}
        >
          <Close size={16} aria-hidden="true" />
        </BaseToast.Close>
      </BaseToast.Content>
    </BaseToast.Root>
  );
}

export const Toast = {
  Provider: ToastProvider,
  Viewport: ToastViewport,
};
