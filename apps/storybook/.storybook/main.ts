import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import tailwindcss from "@tailwindcss/vite";
import type { StorybookConfig } from "@storybook/react-vite";

const root = join(dirname(fileURLToPath(import.meta.url)), "../../..");

/**
 * A UI item that another distributed file imports.
 *
 * Two keys per item, on purpose. A distributed file uses the CONSUMER's path
 * (`@/ui/badge` — the manifest's install target), while tests and stories use
 * this repo's folder path (`@/ui/badge/badge.tsx`). Vite matches a string
 * alias as a PREFIX, so the folder form has to come first or it resolves to
 * `.../badge.tsx/badge.tsx`. `check:dependencies` fails the build if a
 * distributed file imports a target with no entry here.
 */
function uiItems(...names: string[]): Record<string, string> {
  return Object.fromEntries(
    names.flatMap((name) => {
      const file = join(root, `registry/ui/${name}/${name}.tsx`);
      return [[`@/ui/${name}/${name}.tsx`, file], [`@/ui/${name}`, file]];
    }),
  );
}

const config: StorybookConfig = {
  /**
   * Stories live next to the components they document, inside `registry/`.
   * They are safe there because the manifest — not the folder — decides what
   * ships, and `check:manifest` rejects any attempt to list a story as a
   * distributable file. Co-location keeps a story from drifting off its
   * component; the gate keeps it out of a consumer's app.
   */
  // RELATIVE, not absolute: Storybook resolves this against the config dir,
  // and addon-vitest re-resolves it the same way. An absolute path silently
  // became ".storybook/Users/..." and matched nothing, so the story test
  // project ran zero tests while reporting success.
  stories: ["../../../registry/**/*.stories.@(ts|tsx)"],

  // addon-vitest is what makes addon-a11y's `test: "error"` actually run.
  // Without it the a11y panel is advisory only and nothing fails — the
  // "installed but unused" failure this system exists to avoid.
  addons: ["@storybook/addon-a11y", "@storybook/addon-docs", "@storybook/addon-vitest"],

  framework: { name: "@storybook/react-vite", options: {} },

  // Serve the registry's own woff2, so Storybook loads the same binary the
  // font item tells consumers to fetch.
  staticDirs: [join(root, "registry/fonts/aspekta")],

  viteFinal: (viteConfig) => ({
    ...viteConfig,
    plugins: [...(viteConfig.plugins ?? []), tailwindcss()],
    resolve: {
      ...viteConfig.resolve,
      alias: {
        ...viteConfig.resolve?.alias,
        // The same specifiers a consumer's app would use, so stories exercise
        // the real import graph rather than a Storybook-only one.
        "@/lib/cn": join(root, "registry/lib/cn/cn.ts"),
        "@/lib/data-slot": join(root, "registry/lib/data-slot/data-slot.ts"),
        "@/lib/chrome-control": join(root, "registry/lib/chrome-control/chrome-control.ts"),
        "@/lib/compose-event-handlers": join(
          root,
          "registry/lib/compose-event-handlers/compose-event-handlers.ts",
        ),
        "@/lib/menu-surface": join(root, "registry/lib/menu-surface/menu-surface.ts"),
        "@/lib/field-lane": join(root, "registry/lib/field-lane/field-lane.ts"),
        "@/lib/motion": join(root, "registry/lib/motion/motion.ts"),
        "@/lib/fade-ramp": join(root, "registry/lib/fade-ramp/fade-ramp.ts"),
        "@/lib/viz": join(root, "registry/lib/viz/viz.ts"),
        "@/lib/graph": join(root, "registry/lib/graph/graph.ts"),
        "@/lib/fx": join(root, "registry/lib/fx/fx.ts"),
        "@/lib/shader-programs": join(root, "registry/lib/shader/shader-programs.ts"),
        "@/lib/shader": join(root, "registry/lib/shader/shader.ts"),
        "@/hooks/use-controllable-state": join(
          root,
          "registry/hooks/use-controllable-state/use-controllable-state.ts",
        ),
        "@/hooks/use-is-stuck": join(root, "registry/hooks/use-is-stuck/use-is-stuck.ts"),
        "@/hooks/use-scroll-edges": join(root, "registry/hooks/use-scroll-edges/use-scroll-edges.ts"),
        "@/hooks/use-graph-viewport": join(root, "registry/hooks/use-graph-viewport/use-graph-viewport.ts"),
        ...uiItems("aspect-ratio", "badge", "button", "calendar", "chart", "checkbox", "combobox", "diagram", "dot-pattern", "fade", "header", "input", "menu", "network", "progress", "sheet", "skeleton", "slider", "table", "status-matrix", "popover", "chat-widget", "presence", "icon-swap", "text-swap", "count"),
        "@/ui": join(root, "registry/ui"),
        // A block imported BY another distributed file, in the consumer's
        // form (`components/blocks/<name>.tsx` is the install target).
        "@/components/blocks/stat-tiles": join(root, "registry/blocks/stat-tiles/stat-tiles.tsx"),
        "@/blocks": join(root, "registry/blocks"),
        "@bydiorama/tokens": join(root, "packages/tokens/src/index.ts"),
      },
    },
  }),
};

export default config;
