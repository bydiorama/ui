import { cliFilename, installCommand, shadcnCommand } from "./install";
import { cleanExample, card as renderCard } from "../../../../scripts/lib/agent-context.mjs";
import data from "../data/catalog.generated.json";

const examples = import.meta.glob<string>("../examples/*.tsx", { eager: true, query: "?raw", import: "default" });
/** The item's type-checked example source, as the reference page shows it. */
export const exampleSource = (name: string) => examples[`../examples/${name}.tsx`] ?? "";

export interface Item {
  name: string; title: string; category: string; type: string;
  status: string; lead: string;
  files: { path: string; target: string }[];
  dependencies: string[]; registryDependencies: string[];
  contrast: { role?: string; fg: string; bg: string; floor: string; light: number; dark: number }[] | null;
  docs: {
    summary: string; composition?: string; design?: string;
    anatomy: { part: string; slot?: string | null; notes?: string }[];
    /** What each visual state draws, with token names; the MCP design view's States section (CONVENTIONS §11). */
    states?: { state: string; draw: string }[];
    props: Record<string, { type?: string; default?: unknown; notes?: string }>;
    do?: string[]; dont?: string[]; motion?: string;
    /** alternative-to: another public item and when to pick it instead (checked by `check:graph`). */
    alternatives?: { name: string; when: string }[];
    knownGaps?: string[]; needsDesign?: string[];
    a11y: { role?: string; keyboard?: { key: string; does: string }[]; [key: string]: unknown };
  };
  changes: { id: string; date: string; kind: string; summary: string }[];
}
export const catalog = data as unknown as { categories: string[]; items: Item[] };

/** The short reference an agent reads before the full twin. */
export const card = (item: Item) => renderCard(item, { install: installCommand(item.name), example: exampleSource(item.name) });

const cell = (value: unknown) => String(value ?? "—").replaceAll("|", "\\|").replaceAll("\n", " ");
export function markdown(item: Item) {
  const list = (values: readonly string[]) => values.map(text => `- ${text}`).join("\n");
  return [
    `# ${item.title}`, item.lead, `Status: ${item.status}. Category: ${item.category}.`,
    "## Installation", `\`\`\`sh\n${installCommand(item.name)}\n\`\`\``,
    `Run it in a project you have [initialised](/docs/#install). To run the CLI from a file instead, [download it](/downloads/${cliFilename}); see [running it from a file](/docs/#from-a-file).`,
    "### Existing shadcn apps", `\`\`\`sh\n${shadcnCommand(item.name)}\n\`\`\``,
    'First add "@bydiorama": "https://raw.githubusercontent.com/bydiorama/ui/main/r/{name}.json" to the registries object in components.json. See /docs/ for tokens, font and alias setup.',
    "## Props", ["| Prop | Type | Default | Notes |", "| --- | --- | --- | --- |",
      ...Object.entries(item.docs.props).map(([name, prop]) => `| ${cell(name)} | ${cell(prop.type)} | ${cell(prop.default)} | ${cell(prop.notes)} |`)].join("\n"),
    "## Anatomy", list(item.docs.anatomy.map(part => `${part.part}${part.slot ? ` (data-slot=${part.slot})` : ""}: ${part.notes ?? ""}`)),
    ...((item.docs.states?.length ?? 0) ? ["## States", list(item.docs.states!.map(({ state, draw }) => `${state}: ${draw}`))] : []),
    ...(item.docs.composition ? ["## Composition", `\`\`\`text\n${item.docs.composition}\n\`\`\``] : []),
    ...(exampleSource(item.name) ? ["## Example", `\`\`\`tsx\n${cleanExample(exampleSource(item.name))}\n\`\`\``] : []),
    "## Accessibility", item.docs.a11y.role ?? "See the keyboard contract below.",
    list((item.docs.a11y.keyboard ?? []).map(row => `${row.key}: ${row.does}`)),
    ...Object.entries(item.docs.a11y).filter(([key, value]) => key !== "role" && typeof value === "string").map(([key, value]) => `### ${key}\n\n${value}`),
    "## Use", list(item.docs.do ?? []),
    "## Avoid", list(item.docs.dont ?? []),
    ...((item.docs.alternatives?.length ?? 0) ? ["## Related", list(item.docs.alternatives!.map(({ name, when }) => {
      const title = catalog.items.find(other => other.name === name)?.title ?? name;
      return `[${title}](/components/${name}/): use it instead when ${when.replace(/\.$/, "")}.`;
    }))] : []),
    ...(item.docs.motion ? ["## Motion", item.docs.motion] : []),
    ...((item.docs.knownGaps?.length ?? 0) ? ["## Known limits", list(item.docs.knownGaps!)] : []),
    "## Source", list(item.files.map(file => `[${file.target}](https://github.com/bydiorama/ui/blob/main/${file.path})`)),
  ].join("\n\n") + "\n";
}
