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

import type { ButtonProps, ButtonShape } from "@/ui/button/button.tsx";
import type { CheckboxProps } from "@/ui/checkbox/checkbox.tsx";
import type { TabsListProps, TabsProps, TabsTabProps } from "@/ui/tabs/tabs.tsx";

import type PaperButton from "../ui/button/button.paper.tsx";
import type PaperCheckbox from "../ui/checkbox/checkbox.paper.tsx";
import type PaperTabsList from "../ui/tabs/tabs-list.paper.tsx";
import type PaperTab from "../ui/tabs/tabs-tab.paper.tsx";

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
];
