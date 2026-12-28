/**
 * Do the Paper components for what an agent does look like the components? Its
 * runs, its plan, its progress and its sources. (ADR 0034) The same check as
 * `paper.browser.test.tsx`.
 */
import { beforeAll, describe, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { FileText, Globe } from "griddy-icons";

import { ChatProgress, type ChatProgressNode, type ChatProgressProps, type ChatProgressStep } from "@/ui/chat-progress/chat-progress.tsx";
import { ChatRunDock, ChatRunMark, type ChatRunMarkProps } from "@/ui/chat-run-dock/chat-run-dock.tsx";
import { ChatSources, type ChatSource } from "@/ui/chat-sources/chat-sources.tsx";
import { ChatTasks, type ChatTask } from "@/ui/chat-tasks/chat-tasks.tsx";

import PaperProgressActivity from "../ui/chat-progress/chat-progress-activity.paper.tsx";
import PaperProgressBranch from "../ui/chat-progress/chat-progress-branch.paper.tsx";
import PaperProgressChip from "../ui/chat-progress/chat-progress-chip.paper.tsx";
import PaperProgressLane from "../ui/chat-progress/chat-progress-lane.paper.tsx";
import PaperProgressStep from "../ui/chat-progress/chat-progress-step.paper.tsx";
import PaperChatProgress from "../ui/chat-progress/chat-progress.paper.tsx";
import PaperChatRun from "../ui/chat-run-dock/chat-run-dock-run.paper.tsx";
import PaperChatRunDock from "../ui/chat-run-dock/chat-run-dock.paper.tsx";
import PaperChatRunMark from "../ui/chat-run-dock/chat-run-mark.paper.tsx";
import PaperSourceCard from "../ui/chat-sources/chat-sources-card.paper.tsx";
import PaperCitation from "../ui/chat-sources/chat-sources-citation.paper.tsx";
import PaperSourcePreview from "../ui/chat-sources/chat-sources-preview.paper.tsx";
import PaperSourceRow from "../ui/chat-sources/chat-sources-row.paper.tsx";
import PaperChatSources from "../ui/chat-sources/chat-sources.paper.tsx";
import PaperProposedTask from "../ui/chat-tasks/chat-tasks-proposed-task.paper.tsx";
import PaperChatTask from "../ui/chat-tasks/chat-tasks-task.paper.tsx";
import PaperChatTasks from "../ui/chat-tasks/chat-tasks.paper.tsx";
import { compareCases, compareDrawing, Inside, mount, Report, SCHEMES, unmount, wide, type Case } from "./paper-harness.tsx";

beforeAll(() => page.viewport(1600, 900));

type Scheme = (typeof SCHEMES)[number];
const noop = () => {};

/** One case with a part of it under the pointer, or in focus as a keyboard puts it. */
async function compareActed(scheme: Scheme, one: Case, target: string, act: "hover" | "focus", atLeast: number) {
  const [pair] = await mount(scheme, [one]);
  const element = pair!.real.querySelector<HTMLElement>(target)!;
  if (act === "hover") await userEvent.hover(element);
  else {
    await userEvent.keyboard("{Tab}");
    element.focus();
  }
  const report = new Report();
  compareDrawing(report, pair!);
  report.done(atLeast);
  await unmount();
}

describe.each(SCHEMES)("Chat run dock in %s", (scheme) => {
  const RUNS = [
    { id: "a", name: "Research", activity: "Reading 12 sources", elapsed: "0:42" },
    { id: "b", name: "Images", activity: "Rendering 3 of 8, and the rest of a line that is too long to fit in the row", elapsed: "1:07", value: 38 },
    { id: "c", name: "Export", activity: "Waiting", value: 3, max: 4 },
  ];
  const drawn = (hasStop: boolean, n: number) => RUNS.slice(0, n).map(({ id, name, activity, elapsed = "", value, max = 100 }) => <PaperChatRun key={id} scheme={scheme} name={name} activity={activity} elapsed={elapsed} value={value === undefined ? "" : String(value)} max={max} hasStop={hasStop} />);

  test("the dock", async () => {
    await compareCases(
      scheme,
      [1, 3].flatMap((n) => [
        // The dock keeps a margin from the composer under it, which Paper leaves to the sheet.
        { name: `${n} with stop`, real: wide(<ChatRunDock className="mx-0" aria-label="Runs" runs={RUNS.slice(0, n)} isHeld onStopAction={noop} stopLabel={(run) => `Stop ${run.name}`} />, 480), paper: wide(<PaperChatRunDock scheme={scheme} runs={drawn(true, n)} />, 480) },
        { name: `${n}`, real: wide(<ChatRunDock className="mx-0" aria-label="Runs" runs={RUNS.slice(0, n)} isHeld />, 480), paper: wide(<PaperChatRunDock scheme={scheme} runs={drawn(false, n)} />, 480) },
      ]),
      150,
    );
  });

  test("the mark", async () => {
    // The props take one kind at a time, and this is any of them.
    const mark = (kind: ChatRunMarkProps["kind"]) => ({ kind, label: "Research" }) as ChatRunMarkProps;
    await compareCases(
      scheme,
      [
        ...(["started", "finished", "failed", "stopped"] as const).flatMap((kind) => [
          { name: kind, real: wide(<ChatRunMark {...mark(kind)} detail="12 sources" />, 480), paper: wide(<PaperChatRunMark scheme={scheme} kind={kind} label="Research" />, 480) },
          { name: `${kind} alone`, real: wide(<ChatRunMark {...mark(kind)} />, 480), paper: wide(<PaperChatRunMark scheme={scheme} kind={kind} label="Research" detail="" />, 480) },
        ]),
        { name: "finished with a button", real: wide(<ChatRunMark kind="finished" label="Research" detail="12 sources" actionLabel="View" onAction={noop} />, 480), paper: wide(<PaperChatRunMark scheme={scheme} label="Research" actionLabel="View" />, 480) },
        { name: "failed with a button", real: wide(<ChatRunMark kind="failed" label="Research" detail="12 sources" retryLabel="Try again" onRetryAction={noop} />, 480), paper: wide(<PaperChatRunMark scheme={scheme} kind="failed" label="Research" retryLabel="Try again" />, 480) },
      ],
      150,
    );
  });
});

describe.each(SCHEMES)("Chat tasks in %s", (scheme) => {
  const LABELS = { done: "Done", current: "Now", pending: "Next" };
  const TASKS = [
    { id: "done", label: "Read the launch notes", status: "done" },
    { id: "current", label: "Draft the post", status: "current" },
    { id: "activity", label: "Draft the post", status: "current", activity: "Second version" },
    { id: "pending", label: "Pick a picture", status: "pending" },
    { id: "needs", label: "Pick a picture", status: "needsYou", needsYouLabel: "Needs you" },
    { id: "failed", label: "Publish", status: "failed", reason: "Could not reach the server" },
    { id: "failed again", label: "Publish", status: "failed", reason: "Could not reach the server", onRetryAction: noop, retryLabel: "Try again" },
    { id: "skipped", label: "Publish", status: "skipped", skippedLabel: "Skipped" },
    { id: "new", label: "Pick a picture", status: "pending", isNew: true, newLabel: "New" },
  ] as ChatTask[];
  const drawn = TASKS.map((task) => {
    const { id, label, status, activity = "", retryLabel = "", isNew = false } = task as ChatTask & { activity?: string; retryLabel?: string; isNew?: boolean };
    return <PaperChatTask key={id} scheme={scheme} label={label} status={status} activity={activity} retryLabel={retryLabel} isNew={isNew} />;
  });
  const PLAN = ["Read the launch notes", "Draft the post", "Pick a picture"].map((label) => ({ id: label, label }));

  test("running, folded, complete and stopped", async () => {
    await compareCases(
      scheme,
      (["running", "complete", "stopped"] as const).flatMap((status) => [
        { name: `${status} open`, real: wide(<ChatTasks status={status} label="Launch post" count="1 of 3" tasks={TASKS} statusLabels={LABELS} isOpen />, 480), paper: wide(<PaperChatTasks scheme={scheme} status={status} tasks={drawn} />, 480) },
        {
          name: `${status} folded`,
          real: wide(<ChatTasks status={status} label="Launch post" count="1 of 3" tasks={TASKS} statusLabels={LABELS} isOpen={false} />, 480),
          paper: wide(<PaperChatTasks scheme={scheme} status={status} tasks={drawn} isOpen={false} currentLabel={status === "running" ? "Draft the post" : ""} />, 480),
        },
      ]),
      200,
    );
  });

  const plan = (name: string, isDroppable: boolean, state: "rest" | "hover" = "rest"): Case => ({
    name,
    real: wide(
      <ChatTasks
        status="proposed"
        label="Launch post"
        count="3 steps"
        tasks={PLAN}
        runLabel="Start"
        onRunAction={noop}
        {...(isDroppable ? { onDropAction: noop, getDropLabel: ({ label }: { label: string }) => `Drop ${label}`, onChangeAction: noop, changeLabel: "Change", footnote: "It takes about a minute." } : {})}
      />,
      480,
    ),
    paper: wide(
      <PaperChatTasks
        scheme={scheme}
        status="proposed"
        count="3 steps"
        {...(isDroppable ? { changeLabel: "Change", footnote: "It takes about a minute." } : {})}
        tasks={PLAN.map(({ label }, i) => <PaperProposedTask key={label} scheme={scheme} number={i + 1} label={label} isDroppable={isDroppable} state={i === 0 ? state : "rest"} />)}
      />,
      480,
    ),
  });

  test("a proposed plan", async () => {
    await compareCases(scheme, [plan("plan", false), plan("plan to change", true)], 60);
    await unmount();
    await compareActed(scheme, plan("plan hover", true, "hover"), '[data-slot="chat-tasks-row"]', "hover", 40);
  });

  test.each(["hover", "focus"] as const)("the header in %s", async (state) => {
    await compareActed(
      scheme,
      { name: state, real: wide(<ChatTasks status="running" label="Launch post" count="1 of 3" tasks={TASKS} statusLabels={LABELS} isOpen={false} />, 480), paper: wide(<PaperChatTasks scheme={scheme} isOpen={false} currentLabel="Draft the post" state={state} />, 480) },
      '[data-slot="chat-tasks-header"]',
      state,
      15,
    );
  });
});

describe.each(SCHEMES)("Chat progress in %s", (scheme) => {
  const retry = { onRetryAction: noop, retryLabel: "Try again" };
  const CHIPS = [{ label: "grid systems 1961" }, { label: "launch-notes.pdf", icon: <FileText /> }];
  const NODES = [
    { id: "done", label: "Searched the brand library", status: "done", duration: "0.8s" },
    { id: "icon", label: "Read two pages", status: "done", icon: <Globe />, chips: CHIPS },
    { id: "detail", label: "Compared them", status: "done", duration: "1.2s", detail: "Both use the same grid" },
    { id: "failed", label: "Opened the archive", status: "failed", duration: "3s", ...retry },
    { id: "current", label: "Draft the post", status: "current", duration: "0:08" },
    { id: "pending", label: "Check it against the brand voice", status: "pending" },
  ] as ChatProgressNode[];
  const chips = (node: ChatProgressNode) => (node.chips ? { chips: node.chips.map(({ label, icon }) => <PaperProgressChip key={label} scheme={scheme} label={label} {...(icon ? { icon: <FileText size={12} /> } : {})} />) } : {});
  const shared = (node: ChatProgressNode) => ({ scheme, label: node.label, status: node.status, duration: node.duration ?? "", detail: node.detail ?? "", retryLabel: node.retryLabel ?? "", ...(node.icon ? { icon: <Globe size={14} /> } : {}), ...chips(node) });
  const drawSteps = (steps: ChatProgressStep[]) =>
    steps.map((step, i) => (
      <PaperProgressStep
        key={step.id}
        {...shared(step)}
        isLast={i === steps.length - 1}
        {...(step.steps ? { steps: step.steps.map((node, j) => <PaperProgressBranch key={node.id} {...shared(node)} isLast={j === step.steps!.length - 1} isLastStep={i === steps.length - 1} />) } : {})}
      />
    ));

  type Drawn = Parameters<typeof PaperChatProgress>[0];
  const make = (name: string, real: ChatProgressProps, paper: Drawn): Case => ({ name, real: wide(<ChatProgress isHeld {...real} />, 480), paper: wide(<PaperChatProgress scheme={scheme} duration="" {...paper} />, 480) });

  test("one line", async () => {
    const stop = { onStopAction: noop, stopLabel: "Stop" };
    // The props take one form at a time, and this is any of three.
    const one = (form: "waiting" | "thinking" | "streaming", rest: object) => ({ form, label: "Working on it", ...rest }) as ChatProgressProps;
    await compareCases(
      scheme,
      [
        make("typing", { form: "typing", who: "Mara", label: "is typing" }, { form: "typing", who: "Mara", label: "is typing" }),
        ...(["waiting", "thinking", "streaming"] as const).flatMap((form) => [
          make(form, one(form, { duration: "0:12" }), { form, label: "Working on it", duration: "0:12" }),
          make(`${form} with stop`, one(form, { ...stop }), { form, label: "Working on it", stopLabel: "Stop" }),
          make(`${form} stopped`, one(form, { stoppedText: "You stopped this", duration: "0:12" }), { form, label: "Working on it", stoppedText: "You stopped this", duration: "0:12" }),
          make(`${form} failed`, one(form, { errorText: "The answer did not arrive" }), { form, label: "Working on it", errorText: "The answer did not arrive" }),
          make(`${form} failed, again`, one(form, { errorText: "The answer did not arrive", ...retry }), { form, label: "Working on it", errorText: "The answer did not arrive", retryLabel: "Try again" }),
        ]),
        make("thinking with an icon", { form: "thinking", label: "Working on it", icon: <Globe /> }, { form: "thinking", label: "Working on it", icon: <Globe size={16} /> }),
        make("measured", { form: "measured", label: "Uploading", value: 48 }, { form: "measured", label: "Uploading", value: 48 }),
        make("measured of 8", { form: "measured", label: "Uploading", value: 3, max: 8 }, { form: "measured", label: "Uploading", value: 3, max: 8 }),
      ],
      200,
    );
  });

  test("the reasoning, and what it is doing", async () => {
    const REASONING = ["The notes name three cities.", "The post should open with the date, then say what changes for each team and where to find the pictures."];
    const ACTIVITIES = [{ verb: "Searched", detail: "the brand library for launch photos" }, { verb: "Read", detail: "a page with a name that is much too long to fit on the one line that it has in here" }];
    await compareCases(
      scheme,
      [
        ...[true, false].flatMap((isOpen) => [
          make(`reasoning ${isOpen}`, { form: "thinking", label: "Thinking", reasoning: REASONING, isOpen, duration: "0:12" }, { form: "thinking", label: "Thinking", reasoning: REASONING.join("\n"), isOpen, duration: "0:12" }),
          make(`reasoning done ${isOpen}`, { form: "thinking", label: "Thinking", reasoning: REASONING, isOpen, isComplete: true, receiptText: "Thought for 12s", expandLabel: "Show" }, { form: "thinking", reasoning: REASONING.join("\n"), isOpen, isComplete: true, receiptText: "Thought for 12s" }),
        ]),
        make("activity", { form: "activity", activities: ACTIVITIES }, { form: "activity", activities: ACTIVITIES.map(({ verb, detail }) => <PaperProgressActivity key={verb} scheme={scheme} verb={verb} detail={detail} />) }),
      ],
      60,
    );
  });

  const BRANCHED: ChatProgressStep[] = [
    { id: "one", label: "Researched the launch", status: "done", duration: "4s", steps: NODES.slice(0, 4) },
    ...NODES.slice(1, 4),
    { id: "two", label: "Writing", status: "current", duration: "0:08", steps: NODES.slice(4) },
  ];

  test("steps, with branches", async () => {
    const steps = { form: "steps", label: "Writing the launch post" } as const;
    const OK = NODES.filter(({ status }) => status === "done");
    await compareCases(
      scheme,
      [
        make("steps", { ...steps, steps: NODES, duration: "0:12" }, { ...steps, steps: drawSteps(NODES), duration: "0:12" }),
        make("branches", { ...steps, steps: BRANCHED }, { ...steps, steps: drawSteps(BRANCHED) }),
        make("folded", { ...steps, steps: NODES, isOpen: false, duration: "0:12" }, { ...steps, steps: drawSteps(NODES), isOpen: false, duration: "0:12" }),
        make("finished", { ...steps, steps: OK, isComplete: true, isOpen: false, receiptText: "Finished 3 steps in 12s", expandLabel: "Show" }, { ...steps, steps: drawSteps(OK), isComplete: true, isOpen: false }),
        make("finished open", { ...steps, steps: OK, isComplete: true, isOpen: true, receiptText: "Finished 3 steps in 12s", expandLabel: "Show" }, { ...steps, steps: drawSteps(OK), isComplete: true }),
        make("finished with a failure", { ...steps, steps: NODES.slice(0, 4), isComplete: true, isOpen: false, receiptText: "Finished 3 steps in 12s", expandLabel: "Show" }, { ...steps, steps: drawSteps(NODES.slice(0, 4)), isComplete: true, isOpen: false, hasFailure: true }),
        make("stopped", { ...steps, steps: NODES, stoppedText: "You stopped this", isOpen: true }, { ...steps, steps: drawSteps(NODES), stoppedText: "You stopped this" }),
      ],
      300,
    );
  });

  test("lanes", async () => {
    const lane = { name: "Research", activity: "Reading 12 sources" };
    const LANES = [
      { id: "done", ...lane, status: "done", duration: "0:42", steps: NODES.slice(0, 2) },
      { id: "current", ...lane, status: "current", duration: "0:42", steps: BRANCHED },
      { id: "plain", ...lane, status: "current", duration: "0:42" },
      { id: "failed", ...lane, status: "failed", duration: "0:42", ...retry },
      { id: "pending", ...lane, status: "pending" },
    ] as Extract<ChatProgressProps, { form: "parallel" }>["lanes"];
    const draw = (open: string) =>
      LANES.map(({ id, name, activity, status, duration = "", retryLabel = "", steps }, i) => (
        <PaperProgressLane key={id} scheme={scheme} name={name} activity={activity} status={status} duration={duration} retryLabel={retryLabel} hasSteps={Boolean(steps)} isOpen={id === open} isLast={i === LANES.length - 1} {...(steps ? { steps: drawSteps(steps) } : {})} />
      ));
    const parallel = { form: "parallel", label: "Three things at once" } as const;
    await compareCases(
      scheme,
      [make("lanes", { ...parallel, lanes: LANES, meta: "5 agents" }, { ...parallel, meta: "5 agents", lanes: draw("") }), make("lanes folded", { ...parallel, lanes: LANES, isOpen: false, duration: "0:12" }, { ...parallel, lanes: draw(""), isOpen: false, duration: "0:12" })],
      100,
    );
    await unmount();
    for (const open of ["done", "current"]) {
      const [pair] = await mount(scheme, [make(`lane ${open} open`, { ...parallel, lanes: LANES }, { ...parallel, lanes: draw(open) })]);
      const lanes = pair!.real.querySelectorAll('[data-slot="chat-progress-lane"]');
      await userEvent.click(lanes[open === "done" ? 0 : 1]!.querySelector("button")!);
      await userEvent.hover(document.body, { position: { x: 1590, y: 890 } });
      (document.activeElement as HTMLElement | null)?.blur();
      const report = new Report();
      compareDrawing(report, pair!);
      report.done(80);
      await unmount();
    }
  });

  test.each(["hover", "focus"] as const)("the first line in %s", async (state) => {
    const steps = { form: "steps", label: "Writing the launch post" } as const;
    await compareActed(scheme, make(state, { ...steps, steps: NODES.slice(0, 2), isComplete: true, receiptText: "Finished 2 steps", expandLabel: "Show" }, { ...steps, isComplete: true, isOpen: false, receiptText: "Finished 2 steps", state }), "button", state, 12);
  });
});

describe.each(SCHEMES)("Chat sources in %s", (scheme) => {
  const LABELS = { openSource: "Open source", previousSource: "Previous", nextSource: "Next", unavailable: "No longer available" };
  const SOURCES: ChatSource[] = [
    { id: "web", kind: "web", title: "Lighthouse at dusk", origin: "moma.example", excerpt: "The lamp is the only saturated mark on the sheet.", href: "https://moma.example/a" },
    { id: "library", kind: "libraryItem", title: "Grid systems, in a title that is far too long to fit on the one line of a row or on the two lines of a card in the block", origin: "Library, page 48", excerpt: "A grid is a working method. It decides the things that should not be decided twice, and leaves the rest open. It has no opinion about the result, which is the point of it, and it is the reason to have one.", href: "/library/grid" },
    { id: "asset", kind: "brandAsset", title: "Colour and contrast", origin: "Guidelines", href: "/brand/4", actionLabel: "Open in guidelines" },
    { id: "file", kind: "file", title: "moodboard.png", origin: "Attached to this chat" },
    { id: "gone", kind: "web", title: "Coastal prints", origin: "tate.example", href: "https://tate.example/a", isUnavailable: true },
  ];
  const KINDS = "web, libraryItem, brandAsset";
  const drawnProps = ({ kind, title, origin, href, isUnavailable = false }: ChatSource, i: number) => ({ scheme, number: String(i + 1), kind, title, origin: isUnavailable ? LABELS.unavailable : origin, isLinked: Boolean(href), isUnavailable });
  const rows = (state: "rest" | "hover" | "focus" = "rest") => SOURCES.map((source, i) => <PaperSourceRow key={source.id} {...drawnProps(source, i)} isExternal={source.kind === "web"} state={i === 0 ? state : "rest"} />);
  const cards = (n: number, state: "rest" | "hover" | "focus" = "rest") => SOURCES.slice(0, n).map((source, i) => <PaperSourceCard key={source.id} {...drawnProps(source, i)} state={i === 0 ? state : "rest"} />);
  const block = (props: Parameters<typeof ChatSources>[0], sources = SOURCES) => wide(<ChatSources.Provider sources={sources} labels={LABELS}><ChatSources {...props} /></ChatSources.Provider>, 480);
  const drawn = (props: Parameters<typeof PaperChatSources>[0]) => wide(<PaperChatSources scheme={scheme} kinds={KINDS} {...props} />, 480);
  const more = (n: number) => `+${n} more`;

  test("the list and the cards", async () => {
    await compareCases(
      scheme,
      [
        { name: "folded", real: block({ label: "5 sources" }), paper: drawn({}) },
        { name: "open", real: block({ label: "5 sources", isOpen: true }), paper: drawn({ isOpen: true, sources: rows() }) },
        { name: "one source", real: block({ label: "1 source", isOpen: true }, SOURCES.slice(0, 1)), paper: wide(<PaperSourceRow {...drawnProps(SOURCES[0]!, 0)} number="" />, 480) },
        { name: "gathering", real: block({ label: "Gathering sources", isGathering: true, isHeld: true }), paper: drawn({ label: "Gathering sources", isGathering: true }) },
        { name: "cards", real: block({ label: "5 sources", layout: "cards", moreLabel: more }), paper: drawn({ layout: "cards", cards: cards(2), kinds: "brandAsset, file, web" }) },
        { name: "three cards", real: block({ label: "3 sources", layout: "cards", moreLabel: more, cardCount: 3 }, SOURCES.slice(0, 3)), paper: drawn({ label: "3 sources", layout: "cards", cards: cards(3), moreLabel: "" }) },
        { name: "cards open", real: block({ label: "5 sources", layout: "cards", moreLabel: more, isOpen: true }), paper: drawn({ layout: "cards", isOpen: true, sources: rows() }) },
      ],
      250,
    );
  });

  test.each(["hover", "focus"] as const)("in %s", async (state) => {
    await compareActed(scheme, { name: "folded line", real: block({ label: "5 sources" }), paper: drawn({ state }) }, '[data-slot="chat-sources-summary"]', state, 12);
    await compareActed(scheme, { name: "row", real: block({ label: "5 sources", isOpen: true }), paper: drawn({ isOpen: true, sources: rows(state) }) }, "a", state, 60);
    const layout = { layout: "cards" } as const;
    await compareActed(scheme, { name: "card", real: block({ label: "5 sources", ...layout, moreLabel: more }), paper: drawn({ ...layout, cards: cards(2, state), kinds: "brandAsset, file, web" }) }, "a", state, 30);
    await compareActed(scheme, { name: "last card", real: block({ label: "5 sources", ...layout, moreLabel: more }), paper: drawn({ ...layout, cards: cards(2), kinds: "brandAsset, file, web", state }) }, '[data-slot="chat-sources-more"]', state, 30);
  });

  const cite = (ids: [string, ...string[]], isStreaming = false) => (
    <Inside>{(container) => <ChatSources.Provider sources={SOURCES} labels={LABELS} isStreaming={isStreaming} container={container}><div style={{ display: "flex" }}><ChatSources.Citation sourceIds={ids} /></div></ChatSources.Provider>}</Inside>
  );
  /** The pill alone: it sits in a line of text, so only its own box is compared. */
  const comparePill = (report: Report, real: HTMLElement, paper: HTMLElement, name: string) => compareDrawing(report, { name, real: real.querySelector<HTMLElement>('[data-slot="chat-sources-citation"]')!, paper });

  test("the citation", async () => {
    const report = new Report();
    const cases = [
      { name: "one", real: cite(["web"]), paper: <PaperCitation scheme={scheme} /> },
      { name: "two", real: cite(["library", "gone"]), paper: <PaperCitation scheme={scheme}>2, 5</PaperCitation> },
      { name: "streaming", real: cite(["web"], true), paper: <PaperCitation scheme={scheme} isStreaming /> },
    ];
    for (const { name, real, paper } of await mount(scheme, cases)) comparePill(report, real, paper, name);
    await unmount();
    for (const state of ["hover", "focus", "open"] as const) {
      const [pair] = await mount(scheme, [{ name: state, real: cite(["web"]), paper: <PaperCitation scheme={scheme} state={state} /> }]);
      const pill = pair!.real.querySelector<HTMLElement>('[data-slot="chat-sources-citation"]')!;
      if (state === "hover") await userEvent.hover(pill);
      else if (state === "focus") {
        await userEvent.keyboard("{Tab}");
        pill.focus();
      } else {
        await userEvent.click(pill);
        await userEvent.hover(document.body, { position: { x: 1590, y: 890 } });
        pill.blur();
      }
      comparePill(report, pair!.real, pair!.paper, state);
      await unmount();
    }
    report.done(60);
  });

  test("the preview", async () => {
    const previews: [string, [string, ...string[]], Parameters<typeof PaperSourcePreview>[0]][] = SOURCES.map((source, i) => [
      source.id,
      [source.id],
      { ...drawnProps(source, i), excerpt: source.excerpt ?? "", isExternal: source.kind === "web", actionLabel: source.actionLabel ?? LABELS.openSource },
    ]);
    previews.push(["grouped", ["web", "library", "file"], { ...drawnProps(SOURCES[0]!, 0), excerpt: SOURCES[0]!.excerpt!, page: 1, count: 3 }]);
    const report = new Report();
    for (const [name, ids, props] of previews) {
      const [pair] = await mount(scheme, [{ name, real: cite(ids), paper: wide(<PaperSourcePreview scheme={scheme} {...props} />) }]);
      await userEvent.click(pair!.real.querySelector('[data-slot="chat-sources-citation"]')!);
      for (let i = 0; i < 40 && !pair!.real.querySelector('[data-slot="popover-content"]'); i++) await new Promise((done) => setTimeout(done, 25));
      compareDrawing(report, { name, real: pair!.real.querySelector<HTMLElement>('[data-slot="popover-content"]')!, paper: pair!.paper.firstElementChild as HTMLElement });
      await unmount();
    }
    report.done(120);
  });
});

