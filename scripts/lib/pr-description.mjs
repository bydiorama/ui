// Checks a pull request's title and description against
// .github/pull_request_template.md. Pure, so the CI wrapper
// (scripts/check-pr-description.mjs) and the tests share it.
//
// A PR opened through the API gets no template: GitHub fills the body only
// in the web form and in `gh pr create`'s editor. A tool that sends an empty
// body, or a title copied from the branch name, passes every other gate.

/** `<Area>: <change>`, where Area is what a reviewer searches for: Tabs, Site, CLI, fx, ADR 0028. */
export const TITLE_PATTERN = /^[^\s:][^:]{0,39}: \S/;

/** The two sections the template keeps even for a small PR. */
export const REQUIRED_SECTIONS = ["What changed and why", "Gates"];

function stripComments(markdown) {
  return markdown.replace(/<!--[\s\S]*?-->/g, "");
}

/** The text under each `## ` heading, with the template's comments removed. */
export function sections(body) {
  const out = new Map();
  let current = null;
  for (const line of stripComments(body ?? "").split(/\r?\n/)) {
    const heading = /^##\s+(.+?)\s*#*\s*$/.exec(line);
    if (heading) {
      current = heading[1];
      out.set(current, "");
    } else if (current) {
      out.set(current, out.get(current) + line + "\n");
    }
  }
  return out;
}

/** Returns a list of problems, each with its fix. Empty means the PR passes. */
export function checkPullRequest({ title, body }) {
  const problems = [];

  if (!TITLE_PATTERN.test(title ?? "")) {
    problems.push(
      `Title "${title ?? ""}" does not follow "<Area>: <change>". ` +
        `Name the component or layer a reviewer would search for, e.g. "Site: …", "CLI: …", "ADR 0031: …".`,
    );
  }

  if (!stripComments(body ?? "").trim()) {
    problems.push(
      "The description is empty. Copy .github/pull_request_template.md into it " +
        "(tools that open PRs through the API do not apply the template).",
    );
    return problems;
  }

  const found = sections(body);
  for (const name of REQUIRED_SECTIONS) {
    if (!found.has(name)) {
      problems.push(`Missing the "## ${name}" section from .github/pull_request_template.md.`);
    } else if (!found.get(name).trim()) {
      problems.push(`"## ${name}" is empty. Fill it in; the template's comment does not count.`);
    }
  }

  return problems;
}
