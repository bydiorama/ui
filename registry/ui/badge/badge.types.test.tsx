/** Compile-time contract tests. `tsc --noEmit` is the runner. */

import { Badge } from "./badge.tsx";

export function Valid() {
  return (
    <>
      <Badge>Unselected</Badge>
      <Badge isSelected size="md">Selected</Badge>
      <Badge intent="success" shape="soft">Ready</Badge>
      <Badge intent="danger">Failed</Badge>
      {/* The old name still compiles for one minor version (#96). */}
      <Badge variant="selected">Selected</Badge>
      <Badge intent={Math.random() > 0.5 ? "success" : undefined}>Maybe</Badge>
      <Badge iconEnd={<svg aria-hidden="true" />}>Selected</Badge>
      <Badge intent="neutral" icon={<svg aria-hidden="true" />}>Growing trend</Badge>
      <Badge
        iconEnd={
          <button type="button" aria-label="Remove Brand Guidelines">
            <svg aria-hidden="true" />
          </button>
        }
      >
        Brand Guidelines
      </Badge>
    </>
  );
}

export function RenamedShape() {
  {/* One vocabulary with Button (§2): `full` and `soft`, the same two words
      for the same two shapes. Kept as compile-time assertions so the old
      names cannot drift back in — the sheet's own legend now calls these
      "Default (soft border radius)" and "Rounded Full". */}
  /* @ts-expect-error shape="pill" was renamed to shape="full" */
  const a = <Badge shape="pill">Selected</Badge>;
  /* @ts-expect-error shape="rounded" was renamed to shape="soft" */
  const b = <Badge shape="rounded">Selected</Badge>;
  return [a, b];
}

export function Invalid() {
  return (
    <>
      {/* A badge with no label is a coloured pill with no meaning. */}
      {/* @ts-expect-error children is required */}
      <Badge isSelected />

      {/* `warning` used to sit here as the unknown variant, and the directive
          reporting as UNUSED is what said the sheet had grown a third status
          tint. `caution` is a synonym the system deliberately does not have. */}
      {/* @ts-expect-error unknown intent */}
      <Badge intent="caution">Careful</Badge>

      {/* A badge is a status or a choice, never both (#96). */}
      {/* @ts-expect-error intent and isSelected together */}
      <Badge intent="success" isSelected>Ready</Badge>

      {/* @ts-expect-error unknown size */}
      <Badge size="lg">Selected</Badge>

      {/* A click handler on a span has no role, no focus and no keyboard
          path. The doc said "don't"; now the type says it too. */}
      {/* @ts-expect-error Badge is not interactive — put the control in iconEnd */}
      <Badge onClick={() => {}}>Selected</Badge>

      {/* A tab stop that announces nothing is worse than no tab stop. */}
      {/* @ts-expect-error Badge takes no tabIndex */}
      <Badge tabIndex={0}>Selected</Badge>
    </>
  );
}
