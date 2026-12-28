# 0034 — Paper components are generated views of the components

**Status:** accepted · 2026-12-15 · applies ADR 0032 (contracts live in code)
to Paper's components, which did not exist when it was written.

## Context

The library file in Paper holds one hand-drawn sheet per component and, until
now, no components. Every screen drawn in Paper therefore redraws its buttons,
and the sheets drift from the code with nothing to notice.

Paper now has components (public beta). One is a React function with inline
styles, typed props and slots, written through its MCP server. A test file
showed what that gives us and what it does not:

- `var(--ui-*)` resolves for colour, type, spacing and radius. A line whose
  **width** is a token (border, outline, shadow ring) disappears without an
  error.
- There are no token modes, `light-dark()` always draws light, and a variable
  set on an element does not reach its children. So dark has to be drawn.
- There are no hooks, handlers or pseudo-classes, so a state has to be drawn.
- Components cannot be shared between files. Cloning a file copies them; one
  source can also be pushed to each file.
- Overrides survive an update when each element keeps the `$id` Paper gave it.

## Decision

1. **A component's Paper version is source in this repo:**
   `registry/<kind>/<item>/<item>.paper.tsx`, beside the component it draws. It
   is written against the code, checked here, then pushed. Nobody edits it in
   Paper, and it is never distributed.
2. **Same props, plus two.** Names, values and defaults are the component's.
   Paper versions may add `state` (hover, pressed, focus) and `scheme` (light,
   dark) and nothing else. What a compound part reads from its parent in code
   becomes a prop (`Tab` gets `isSelected`). Every other difference is listed in
   `registry/test/paper.types.test.tsx`.
3. **Dark is a second set of colour tokens,** `--ui-dark-*`, generated from the
   DTCG files. They exist in Paper only. They and `scheme` go when Paper has
   token modes.
4. **Four checks, none of which needs Paper:**

   | Question | Where |
   |---|---|
   | Will Paper accept it and draw it whole? | `pnpm check:paper` |
   | Are the props the component's? | `registry/test/paper.types.test.tsx`, in `pnpm type-check` |
   | Does it look like the component? | `registry/test/paper.browser.test.tsx` and `paper-parts.browser.test.tsx`, in `pnpm test:browser` |
   | Is the version in Paper the current one? | `pnpm check:paper`, against `design/paper/components.lock.json` |

5. **An agent pushes, and looks.** CI cannot read or write Paper, and the checks
   run in Chromium. `scripts/paper-component.mjs` prints the module to push,
   carries over Paper's `$id`s, refuses when someone edited the component in
   Paper, and records the push. The agent then looks at both schemes.

## Differences worth knowing

- **Button's `shape` has a third value, `brand`,** and it is the default. In
  code, leaving `shape` out follows the theme's control corners, but Paper
  refuses a value prop with no default. `soft` would be wrong for a brand whose
  controls are pills.
- **An optional `intent` has the value `none`,** for the same reason: in Badge,
  Avatar and Meter, leaving it out means no status.
- **Progress has no `gradient` variant.** Paper holds no gradient token, so a drawn
  gradient would keep Diorama's colours in a file with another brand.
- **An icon in a slot keeps its own colour.** Paper passes no `currentColor`
  into a slot, so whoever places the icon colours it.

## Out of scope

- Generating the Paper source from the component. The class recipes, Base UI
  behaviour and context do not translate mechanically, and the render check
  already catches a wrong translation.
- Charts, diagrams and motion or layout primitives. Their shape comes from data
  or from movement, so they stay sheets.
- The press scale, and a hover that depends on the surface behind the control.

## Consequences

- A visual change to a component with a Paper source touches both files. The
  type-check or the browser test says so.
- Changing a published prop breaks instances in every Paper file that has it, so
  open API questions are settled before a component is published.
- The format is in beta. If it changes, the sources are edited once and pushed
  again; nothing is redrawn.
