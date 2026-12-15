/**
 * Do the Paper components take the props the components take? (ADR 0034)
 *
 * `tsc` is the runner, as for every `*.types.test.tsx`. A designer sets these
 * props on an instance and an agent copies them into code, so a name or value
 * that exists on one side only is a screen that cannot be built as drawn.
 *
 * Each row compares one Paper source with the real props and names every
 * deliberate difference. Whatever is left over fails, and the error names it:
 * "Type '"inverse"' does not satisfy the constraint 'never'". A prop added to
 * a component therefore fails here until it is drawn or listed as omitted.
 *
 * Defaults are not types. `paper.browser.test.tsx` renders each component with
 * no optional props beside its Paper source with none.
 */
import type { ButtonHTMLAttributes, ComponentProps, HTMLAttributes, InputHTMLAttributes } from "react";

import type { AvatarGroupProps, AvatarIntent, AvatarProps } from "@/ui/avatar/avatar.tsx";
import type { BadgeIntent, BadgeProps } from "@/ui/badge/badge.tsx";
import type { ButtonProps, ButtonShape } from "@/ui/button/button.tsx";
import type { CheckboxProps } from "@/ui/checkbox/checkbox.tsx";
import type { MeterIntent, MeterProps } from "@/ui/meter/meter.tsx";
import type { ProgressProps, ProgressVariant } from "@/ui/progress/progress.tsx";
import type { SkeletonProps } from "@/ui/skeleton/skeleton.tsx";
import type { SwitchProps } from "@/ui/switch/switch.tsx";
import type { TabsListProps, TabsProps, TabsTabProps } from "@/ui/tabs/tabs.tsx";
import type { ThumbnailGroupProps, ThumbnailProps } from "@/ui/thumbnail/thumbnail.tsx";

import type PaperAvatarGroup from "../ui/avatar/avatar-group.paper.tsx";
import type PaperAvatar from "../ui/avatar/avatar.paper.tsx";
import type PaperBadge from "../ui/badge/badge.paper.tsx";
import type PaperButton from "../ui/button/button.paper.tsx";
import type PaperCheckbox from "../ui/checkbox/checkbox.paper.tsx";
import type PaperMeter from "../ui/meter/meter.paper.tsx";
import type PaperProgress from "../ui/progress/progress.paper.tsx";
import type PaperSkeleton from "../ui/skeleton/skeleton.paper.tsx";
import type PaperSwitch from "../ui/switch/switch.paper.tsx";
import type PaperTabsList from "../ui/tabs/tabs-list.paper.tsx";
import type PaperTab from "../ui/tabs/tabs-tab.paper.tsx";
import type PaperThumbnailGroup from "../ui/thumbnail/thumbnail-group.paper.tsx";
import type PaperThumbnail from "../ui/thumbnail/thumbnail.paper.tsx";

/** The only two props every Paper component may add: states and schemes are the browser's in code. */
type PaperOnly = "state" | "scheme";

type KeyOf<T> = T extends unknown ? keyof T : never;
type ValueOf<T, K> = T extends unknown ? (K extends keyof T ? NonNullable<T[K]> : never) : never;
type Equal<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

interface Differences {
  /** Real props Paper does not draw. */
  omitted?: string;
  /** Props drawn with another type, because Paper's panel cannot edit the real one. */
  retyped?: string;
  /** Values the component reads from its parent, which a Paper component cannot. */
  fromParent?: string;
}
type Listed<D, K extends keyof Differences> = K extends unknown ? (D extends Record<K, infer Names> ? Names : never) : never;

/** The real props that are the component's own: not the element's, and not the part name every component owns. */
type Own<Real, Native> = Exclude<KeyOf<Real>, keyof Native | "children" | "data-slot">;

/** Every undeclared difference, and every declared one that is no longer true. `never` when the two agree. */
type Undeclared<Real, Native, Paper, D extends Differences | object> =
  | Exclude<Own<Real, Native>, keyof Paper | Listed<D, "omitted">>
  | Exclude<keyof Paper, Own<Real, Native> | PaperOnly | "children" | Listed<D, "fromParent">>
  | Extract<keyof Paper, Listed<D, "omitted">>
  | Exclude<Listed<D, "omitted" | "retyped">, Own<Real, Native>>
  | {
      [K in Exclude<keyof Paper & Own<Real, Native>, Listed<D, "retyped">>]: Equal<
        NonNullable<Paper[K]>,
        ValueOf<Real, K>
      > extends true
        ? never
        : [prop: K, onlyInPaper: Exclude<NonNullable<Paper[K]>, ValueOf<Real, K>>, onlyInCode: Exclude<ValueOf<Real, K>, NonNullable<Paper[K]>>];
    }[Exclude<keyof Paper & Own<Real, Native>, Listed<D, "retyped">>];

type Nothing<T extends never> = T;

/** An optional enum: Paper needs a value for leaving it out, and `none` is that value. */
type WithNone<Paper, Real extends string> = Equal<NonNullable<Paper>, Real | "none"> extends true ? never : [Paper, Real];

export type Checks = [
  Nothing<
    Undeclared<
      ButtonProps,
      ButtonHTMLAttributes<HTMLButtonElement>,
      ComponentProps<typeof PaperButton>,
      { omitted: "render" | "staticTap"; retyped: "shape" }
    >
  >,
  // Omitting `shape` follows the brand, and Paper needs a value for that.
  Nothing<Exclude<ComponentProps<typeof PaperButton>["shape"], ButtonShape | "brand" | undefined>>,
  Nothing<Exclude<ButtonShape, ComponentProps<typeof PaperButton>["shape"]>>,

  Nothing<
    Undeclared<
      CheckboxProps,
      InputHTMLAttributes<HTMLInputElement>,
      ComponentProps<typeof PaperCheckbox>,
      { omitted: "defaultIsChecked" | "onCheckedChange"; retyped: "description" }
    >
  >,

  Nothing<
    Undeclared<
      TabsTabProps & Pick<TabsProps, "variant" | "orientation">,
      HTMLAttributes<HTMLButtonElement>,
      ComponentProps<typeof PaperTab>,
      { omitted: "value"; retyped: "count"; fromParent: "isSelected" }
    >
  >,
  Nothing<
    Undeclared<
      TabsListProps & Pick<TabsProps, "variant" | "orientation">,
      HTMLAttributes<HTMLDivElement>,
      ComponentProps<typeof PaperTabsList>,
      object
    >
  >,

  // `variant` is Badge's deprecated alias, and `status` Avatar's and Meter's (#96).
  Nothing<Undeclared<BadgeProps, HTMLAttributes<HTMLSpanElement>, ComponentProps<typeof PaperBadge>, { omitted: "variant"; retyped: "intent" }>>,
  Nothing<WithNone<ComponentProps<typeof PaperBadge>["intent"], BadgeIntent>>,

  Nothing<
    Undeclared<AvatarProps, HTMLAttributes<HTMLSpanElement>, ComponentProps<typeof PaperAvatar>, { omitted: "status" | "statusLabel"; retyped: "intent" }>
  >,
  Nothing<WithNone<ComponentProps<typeof PaperAvatar>["intent"], AvatarIntent>>,
  Nothing<Undeclared<AvatarGroupProps, HTMLAttributes<HTMLSpanElement>, ComponentProps<typeof PaperAvatarGroup>, { omitted: "overflowLabel" }>>,

  Nothing<
    Undeclared<
      SwitchProps,
      InputHTMLAttributes<HTMLInputElement>,
      ComponentProps<typeof PaperSwitch>,
      { omitted: "defaultIsChecked" | "onCheckedChange"; retyped: "description" }
    >
  >,

  // Paper holds no gradient token, so a drawn gradient would ignore the file's brand.
  Nothing<Undeclared<ProgressProps, HTMLAttributes<HTMLDivElement>, ComponentProps<typeof PaperProgress>, { retyped: "variant" }>>,
  Nothing<Equal<NonNullable<ComponentProps<typeof PaperProgress>["variant"]>, Exclude<ProgressVariant, "gradient">> extends true ? never : "variant">,

  Nothing<Undeclared<MeterProps, HTMLAttributes<HTMLDivElement>, ComponentProps<typeof PaperMeter>, { omitted: "status"; retyped: "intent" }>>,
  Nothing<WithNone<ComponentProps<typeof PaperMeter>["intent"], MeterIntent>>,

  Nothing<Undeclared<SkeletonProps, HTMLAttributes<HTMLDivElement>, ComponentProps<typeof PaperSkeleton>, object>>,

  // The remove control is drawn by `state`, since code shows it on hover and focus only.
  Nothing<
    Undeclared<ThumbnailProps, HTMLAttributes<HTMLSpanElement>, ComponentProps<typeof PaperThumbnail>, { omitted: "alt" | "onRemove" | "removeLabel" }>
  >,
  Nothing<Undeclared<ThumbnailGroupProps, HTMLAttributes<HTMLSpanElement>, ComponentProps<typeof PaperThumbnailGroup>, { omitted: "overflowLabel" }>>,
];
