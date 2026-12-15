// A DTCG colour as Paper stores it. Its own module because the browser test
// that compares Paper sources with the components imports it too, and cannot
// load anything that reads files.

/** Hex, or rgba() when the colour is translucent. */
export function paperColor(value) {
  if (value.alpha === undefined) return value.hex.toUpperCase();
  return `rgba(${value.components.map((c) => Math.round(c * 255)).join(", ")}, ${value.alpha})`;
}

/** `--ui-bg-base` -> `--ui-dark-bg-base`: the dark value of a colour, until Paper has modes (ADR 0034). */
export const darkName = (name) => name.replace(/^--ui-/, "--ui-dark-");

/** Every colour in a DTCG scheme file, as [CSS variable, Paper value]. */
export function paperColors(node) {
  return Object.entries(node).flatMap(([key, value]) => {
    if (key.startsWith("$") || !value || typeof value !== "object") return [];
    if (!("$value" in value)) return paperColors(value);
    const css = value.$extensions?.["bydiorama.ui"]?.css;
    return css && value.$type === "color" ? [[css, paperColor(value.$value)]] : [];
  });
}
