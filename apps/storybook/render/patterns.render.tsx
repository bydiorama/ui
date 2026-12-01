/// <reference types="vite/client" />
/**
 * Reference renders for the pattern records (docs/agent-context-plan.md,
 * Step 4). Run with `pnpm patterns:render`; config in
 * ../vitest.patterns.config.ts, which names each pattern and the story its
 * record's skeleton was read from.
 *
 * Each story renders once, in the light scheme under theme zero, in a frame
 * as wide as the viewport, and is written to apps/site/public/patterns/ at
 * DPR 1. A block's frame then shrinks to the block's own width plus its
 * padding, so a 774px card is not a 1280px picture of mostly nothing.
 *
 * Not a regression test: nothing is compared. The output is a picture for
 * vision-capable models and the eval's reference, committed after a person
 * has looked at it. It is machine-specific (font rasterisation differs
 * between macOS and Linux), and stable run to run on one machine.
 */
import { afterEach, expect, inject, test } from "vitest";
import { page } from "vitest/browser";
import { act, type ComponentType } from "react";
import { createRoot, type Root } from "react-dom/client";
import { composeStory } from "@storybook/react-vite";
import type { Meta, StoryObj } from "@storybook/react-vite";

import { resolveThemePair, toStyleObject, THEME_ZERO, ZERO_AUTHORED } from "@bydiorama/tokens";

interface PatternTarget {
  name: string;
  kind: "block" | "screen";
  story: string;
  /** Repo-relative path of the story file. */
  file: string;
}

declare module "vitest" {
  export interface ProvidedContext {
    patterns: PatternTarget[];
    viewport: { width: number; height: number };
  }
}

type StoryModule = Record<string, unknown> & { default: Meta };

/** Every block and screen story, by repo-relative path. */
const modules = Object.fromEntries(
  Object.entries(import.meta.glob<StoryModule>("../../../registry/{blocks,screens}/*/*.stories.tsx")).map(([path, load]) => [
    path.replace(/^(?:\.\.\/)+/, ""),
    load,
  ]),
);

const PAIR = resolveThemePair(THEME_ZERO, { authored: ZERO_AUTHORED });
const SCHEME = "light";
/** Storybook's own `padded` layout pads; `fullscreen` does not. */
const PADDING = { padded: 24, fullscreen: 0 } as const;

let frame: HTMLDivElement | null = null;
let root: Root | null = null;

afterEach(() => {
  act(() => root?.unmount());
  frame?.remove();
  root = null;
  frame = null;
});

/** Fonts, two frames for ResizeObserver, then every animation at rest (as matrix.visual.test.tsx settles). */
async function settle(el: Element) {
  await act(async () => {
    await document.fonts.ready;
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  });
  await act(async () => {
    const finite: Animation[] = [];
    for (const animation of el.getAnimations({ subtree: true })) {
      if (animation.effect?.getTiming().iterations === Number.POSITIVE_INFINITY) {
        animation.pause();
        animation.currentTime = 0;
      } else {
        finite.push(animation);
      }
    }
    await Promise.all(finite.map((a) => a.finished.catch(() => undefined)));
  });
}

const patterns = inject("patterns");
const viewport = inject("viewport");

test("every pattern has a story file to render", () => {
  expect(patterns.length, "the generator returned no patterns").toBeGreaterThan(0);
  for (const { name, file } of patterns) expect(modules[file], `${name}: no story file at ${file}`).toBeDefined();
});

for (const { name, kind, story, file } of patterns) {
  test(`${name} (${kind}, ${story})`, async () => {
    const mod = await modules[file]!();
    const exported = mod[story] as StoryObj | undefined;
    expect(exported, `${file} exports no ${story}`).toBeDefined();
    const Story = composeStory(exported!, mod.default) as unknown as ComponentType;
    const layout = (mod.default.parameters?.["layout"] as keyof typeof PADDING | undefined) ?? "padded";
    const padding = PADDING[layout];

    frame = document.createElement("div");
    // DOM custom properties need setProperty; Object.assign only creates JS keys.
    for (const [prop, value] of Object.entries(toStyleObject(PAIR, SCHEME))) {
      if (prop.startsWith("--")) frame.style.setProperty(prop, value);
    }
    Object.assign(frame.style, { width: `${viewport.width}px`, padding: `${padding}px`, colorScheme: SCHEME });
    frame.className = "bg-base";
    document.body.style.margin = "0";
    document.body.appendChild(frame);
    root = createRoot(frame);
    act(() => root!.render(<Story />));
    await settle(frame);

    if (kind === "block") {
      // The block's own width (its story sets a max-width), not the viewport's.
      const content = Math.ceil(frame.firstElementChild!.getBoundingClientRect().width);
      frame.style.width = `${Math.min(viewport.width, content + 2 * padding)}px`;
      await settle(frame);
    }

    // Nothing may fall outside the capture: what passes the iframe's edge is
    // cropped sideways and painted blank downwards (matrix.visual.test.tsx).
    expect(frame.scrollWidth, `${name}: content is wider than its ${frame.clientWidth}px frame`).toBeLessThanOrEqual(frame.clientWidth);
    const bottom = Math.ceil(frame.getBoundingClientRect().bottom);
    expect(bottom, `${name}: the frame ends at ${bottom}px in a ${window.innerHeight}px viewport`).toBeLessThanOrEqual(window.innerHeight);

    await page.screenshot({ element: frame, path: `../../site/public/patterns/${name}.png` });
  });
}
