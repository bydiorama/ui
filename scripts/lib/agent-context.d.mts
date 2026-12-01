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
/** Whole sentences from the start of `text` that fit in `max` characters, always the first. */
export function firstSentences(text: string | undefined, max?: number): string;
/** What one visual state draws, authored in a typed doc's `states`. */
export interface DrawnState { state: string; draw: string }
/** `--ui-*` names in authored states that the theme does not define. */
export function unknownStateTokens(states: readonly DrawnState[] | undefined, theme: unknown): string[];
/** A type role's size, line height and weight, as a drawing tool sets them. */
export function typeValue(token: string, theme: unknown): string;
/** Per-size class lists in a component's source, merged per step (`sm`, `md`, `lg`). */
export function sizeRecords(source: string): Map<string, string[]>;
/** One line per size naming what each value is for, and the tokens those lines cover. */
export function sizeRows(records: Map<string, string[]>, theme: unknown, fallback?: string): { rows: string[]; covered: Set<string> };
/** Whether a `dont` entry is about code (props, refs, attributes) rather than the drawing. */
export function isCodeOnly(text: string): boolean;
/** One griddy-icons glyph as SVG a design tool pastes as it is. */
export function iconSvg(name: string, paths: ReadonlyArray<{ d: string; fillRule?: string; clipRule?: string }>, fill?: string): string;
/** One effect as `EFFECTS` (registry/lib/fx/fx.ts) gives it. */
export interface EffectLike { kind: "css" | "shader"; sheet: string; job: string; on: readonly string[] }
/** How to draw a CSS effect in a design tool. */
export interface EffectDrawing { draw: readonly string[]; limit?: string }
/** The effects list and one view per effect, for `ui_get effects` and `effects/<name>`. */
export function effectViews(effects: Record<string, EffectLike>, drawings: Record<string, EffectDrawing>): { index: string; views: Record<string, string> };
export function resolveValue(name: string, theme: unknown): string | null;
export function tokenGroups(theme: unknown): Record<string, string>;
