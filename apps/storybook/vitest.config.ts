import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";
import type { BrowserCommand } from "vitest/node";
import { storybookTest } from "@storybook/addon-vitest/vitest-plugin";
import { playwright } from "@vitest/browser-playwright";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "../..");

/**
 * A UI item that another distributed file imports — see the fuller note in
 * `.storybook/main.ts`. Two keys per item, longer first, because Vite matches
 * a string alias as a prefix.
 */
function uiItems(...names: string[]): Record<string, string> {
  return Object.fromEntries(
    names.flatMap((name) => {
      const file = join(root, `registry/ui/${name}/${name}.tsx`);
      return [[`@/ui/${name}/${name}.tsx`, file], [`@/ui/${name}`, file]];
    }),
  );
}

/**
 * Turns Chromium's forced-colours emulation on or off for the test page.
 *
 * Before this, forced colours could only be checked by finding a matching
 * `@media (forced-colors: active)` rule in the stylesheet, which proves the
 * rule exists and nothing about what it paints. With the media emulated,
 * `getComputedStyle` answers in forced colours, so a test can read the
 * resolved value. Callers must turn it off again in `afterEach`.
 * Declared for tests in `registry/test/browser-commands.d.ts`.
 */
const setForcedColors: BrowserCommand<[active: boolean]> = async (ctx, active) => {
  await ctx.page.emulateMedia({ forcedColors: active ? "active" : "none" });
};

/** A fresh provider per project — vitest cannot share one factory instance. */
const browser = () => ({
  enabled: true as const,
  provider: playwright(),
  headless: true,
  instances: [{ browser: "chromium" as const }],
  commands: { setForcedColors },
});

/**
 * Interaction tests run in a REAL browser (Playwright/Chromium), not jsdom.
 *
 * That is not incidental. The behaviours this suite exists to prove — implicit
 * activation of a <button> by Enter and Space, and which activation methods
 * apply `:active` — are user-agent behaviours that jsdom does not implement.
 * A jsdom run would report confident, wrong answers about exactly the thing
 * being asserted (CONVENTIONS §10).
 */
export default defineConfig({
  // Serves the registry's Aspekta woff2 at /AspektaVF.woff2 — same URL the
  // Storybook staticDirs serve — so the font-loading assertion is real.
  publicDir: join(root, "registry/fonts/aspekta"),
  plugins: [react(), tailwindcss()],

  /**
   * Pre-bundle everything BEFORE the run instead of discovering imports during
   * it. Without this, adding a story file made the first `test:browser` fail
   * those stories and the second pass — Vite found a new dependency mid-run,
   * re-optimised, and reloaded the page under the test ("Vite unexpectedly
   * reloaded a test"). Three separate components hit it. A suite whose first
   * run after an edit is untrustworthy trains people to re-run instead of to
   * read the failure, which is worse than the flake.
   *
   * THIS LIST MUST GROW. It is explicit, so the first component to import a
   * new behaviour-layer module reintroduces the flake until its subpath is
   * added here — Tabs did exactly that. If you add a `@base-ui/*`
   * import anywhere, add it below in the same commit.
   */
  optimizeDeps: {
    include: [
      "react", "react-dom", "react-dom/client", "react/jsx-runtime", "react/jsx-dev-runtime",
      // Pre-bundled with the rest of React: left to on-demand optimisation it
      // loads a SECOND React copy, and the first hook a server-rendered
      // component calls throws "Invalid hook call" (Fade's SSR test).
      "react-dom/server",
      "@base-ui/react/accordion",
      // Chat Progress, Chat Tasks and Chat Sources disclose with Collapsible;
      // Chat Sources renders its marker through useRender.
      "@base-ui/react/collapsible",
      "@base-ui/react/use-render",
      "@base-ui/react/popover",
      "@base-ui/react/dialog",
      "@base-ui/react/combobox",
      "@base-ui/react/menu",
      "@base-ui/react/number-field",
      "@base-ui/react/context-menu",
      "@base-ui/react/select",
      "@base-ui/react/slider",
      "@base-ui/react/tabs",
      "@base-ui/react/toast",
      "@base-ui/react/tooltip",
      "griddy-icons",
      "clsx", "tailwind-merge",
    ],
  },
  resolve: {
    alias: {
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
      "@/components/blocks/stat-tiles": join(root, "registry/blocks/stat-tiles/stat-tiles.tsx"),
      "@/blocks": join(root, "registry/blocks"),
      "@bydiorama/tokens": join(root, "packages/tokens/src/index.ts"),
    },
  },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: "contract",
          include: [join(root, "registry/**/*.browser.test.tsx")],
          setupFiles: [join(here, "vitest.setup.ts")],
          browser: {
            ...browser(),
            // Off for the same reason as the visual project below, and for a
            // sharper one: a failing contract test writes its capture relative
            // to the TEST FILE, so a failure in `registry/visual/` lands
            // unreviewed PNGs inside `__screenshots__/` — the one directory in
            // this repo whose contents are a committed, reviewed artefact.
            // Six of them appeared there the first time the geometry gate was
            // made to fail on purpose. Nothing in that folder should ever
            // arrive by accident.
            screenshotFailures: false,
          },
        },
      },
      {
        /**
         * Visual regression. Separate from `contract` because its baselines
         * are platform-specific — font rasterisation differs between macOS
         * and Linux, so vitest keeps a `-chromium-darwin` and a
         * `-chromium-linux` set and never compares one against the other.
         * Kept out of `test:browser` because it is slower and its baselines
         * are a reviewed artefact; CI runs it as its own job inside a pinned
         * Playwright container.
         */
        extends: true,
        test: {
          name: "visual",
          include: [join(root, "registry/**/*.visual.test.tsx")],
          setupFiles: [join(here, "vitest.setup.ts")],
          browser: {
            ...browser(),
            // The PAGE viewport, which is not the same thing as the test
            // viewport below. Vitest runs each test in an IFRAME sized to
            // `viewport`, inside a page that Playwright defaults to 1280x720 —
            // and when the iframe does not fit, it is SCALED DOWN to fit.
            //
            // An 800x900 iframe in a 720-tall page is 720/900 = 0.8, and for
            // its entire existence every baseline in this repo was written at
            // exactly 0.8: a 200x100 probe box captured as 160x80. Nothing
            // reported it, because a uniformly scaled baseline compares
            // cleanly against a uniformly scaled capture — the suite was
            // internally consistent and externally wrong.
            //
            // What it cost is the fine detail. At 0.8 a 1px border and a
            // 1.5px ring both resample into the same blur, so the distinction
            // ADR 0010 exists to defend was the first thing the gate lost —
            // while `allowedMismatchedPixels: 0` advertised total precision.
            //
            // Making the page bigger than the frame is what fixes it. Capping
            // the frame instead would have traded the downscale straight back
            // for the crop this project fixed a day earlier.
            provider: playwright({ contextOptions: { viewport: { width: 1400, height: 1200 } } }),
            // The viewport must be WIDER than the frame the matrix mounts
            // (560px + 24px padding either side). Vitest's default is 414px,
            // and `elementLocator().toMatchScreenshot()` captures only what is
            // visible — so every baseline in this repo was silently cropped at
            // ~450px for its entire existence, and nothing to the right of
            // that had ever been compared. Card Sorting's trailing Switch and
            // Input's trailing icons both sat in the blind spot.
            viewport: { width: 800, height: 900 },
            // Baselines are a deliberate, COMMITTED artefact. Failure captures
            // are debris and would land in the same folder, so they are turned
            // off here — the diff image in .vitest-attachments is enough, and
            // it keeps the baseline directory free of anything unreviewed.
            screenshotFailures: false,
          },
        },
      },
      {
        // Runs every story as a test with axe attached. addon-a11y's
        // `test: "error"` only bites here — a build merely compiles stories.
        extends: true,
        plugins: [storybookTest({ configDir: join(here, ".storybook") })],
        test: {
          name: "stories",
          setupFiles: [join(here, "vitest.setup.ts")],
          browser: browser(),
        },
      },
    ],
  },
});
