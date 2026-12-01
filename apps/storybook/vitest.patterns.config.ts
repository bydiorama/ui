import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";
import { playwright } from "@vitest/browser-playwright";

import base from "./vitest.config.ts";
import { buildPatterns } from "../../scripts/lib/patterns.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "../..");

/**
 * Reference renders for the pattern records (docs/agent-context-plan.md,
 * Step 4): `pnpm patterns:render` writes one PNG per block and screen to
 * apps/site/public/patterns/, and each record links it.
 *
 * Its own config, not a fourth project in vitest.config.ts, so reading the
 * records happens only here: a story the generator cannot read fails this
 * command, not `test:browser`. It reuses that config's plugins, aliases and
 * pre-bundled dependencies, and replaces its projects.
 *
 * Which story to render comes from the generator itself, so the picture is
 * always of the story the record's skeleton was read from.
 */
const patterns = buildPatterns(root).map(({ name, kind, story }) => ({
  name,
  kind,
  story,
  file: `registry/${kind === "block" ? "blocks" : "screens"}/${name}/${name}.stories.tsx`,
}));

/** The frame the stories render in: a common laptop width, at DPR 1. */
const VIEWPORT ={ width: 1280, height: 900 } as const;

export default defineConfig({
  ...base,
  test: {
    ...base.test,
    projects: [
      {
        extends: true,
        test: {
          name: "patterns",
          include: [join(here, "render/patterns.render.tsx")],
          setupFiles: [join(here, "vitest.setup.ts")],
          provide: { patterns, viewport: VIEWPORT },
          browser: {
            enabled: true,
            headless: true,
            instances: [{ browser: "chromium" }],
            // The page must be larger than the test iframe, or vitest scales
            // the iframe down to fit and every render is resampled (see the
            // visual project in vitest.config.ts, which learned this first).
            provider: playwright({ contextOptions: { viewport: { width: 1400, height: 1200 }, deviceScaleFactor: 1, colorScheme: "light" } }),
            viewport: VIEWPORT,
            screenshotFailures: false,
          },
        },
      },
    ],
  },
});
