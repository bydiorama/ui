/**
 * `@bydiorama/tokens`, compiled into this CLI (ADR 0033). The package is
 * unpublished (issue #30) and ships TypeScript source, so the CLI's build
 * compiles it beside its own code: `../../tokens/src` is
 * `packages/tokens/src` in a checkout and `dist/tokens/src` when published.
 * Everything the CLI needs from tokens comes through this one module.
 */
export * from "../../tokens/src/index.ts";
