// Types for agent-context.mjs. See that file for why it stays plain `.mjs`.

export const CARD_MAX_BYTES: number;
export const CARD_AVOID_COUNT: number;

/** alternative-to: another public item, by registry name, and when to pick it instead. */
export interface Alternative {
  name: string;
  when: string;
}

export interface CardItem {
  name: string;
  title: string;
  lead: string;
  docs: {
    composition?: string;
    dont?: readonly string[];
    alternatives?: readonly Alternative[];
    props?: Record<string, { type?: string; default?: unknown; required?: boolean; notes?: string }>;
  };
}

export function related(docs: { alternatives?: readonly Alternative[] }): string;
export function cleanExample(source: string): string;
export function card(item: CardItem, options?: { install?: string; example?: string }): string;
/** Typeface and size scales as Markdown, resolved from a theme read by `readTheme`. */
export function foundations(theme: unknown, roles?: readonly ColourRoleLike[]): string;
/** The fields of `ColourRole` (packages/tokens/src/roles.ts) the renderer reads. */
export interface ColourRoleLike { name: string; tokens: readonly string[]; use: string; notFor?: string; ink?: string; pairs?: ReadonlyArray<readonly [string, string]> }
/** Foundations and every token group as one Markdown page, for `/tokens.md`. */
export function tokenReference(theme: unknown, roles?: readonly ColourRoleLike[]): string;
export function readTheme(css: string): unknown;
export function colourRoleLines(roles: readonly ColourRoleLike[]): string[];
