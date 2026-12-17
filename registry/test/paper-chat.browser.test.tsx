/**
 * Do the Paper components for the chat thread look like the components? (ADR
 * 0034) The same check as `paper.browser.test.tsx`.
 */
import { beforeAll, describe, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Copy, FileText, Plus } from "griddy-icons";
import type { ComponentProps } from "react";

import { Badge } from "@/ui/badge/badge.tsx";
import { Button } from "@/ui/button/button.tsx";
import { ChatComposer, type ChatComposerProps } from "@/ui/chat-composer/chat-composer.tsx";
import { ChatMessage } from "@/ui/chat-message/chat-message.tsx";
import { ChatQuestionnaire } from "@/ui/chat-questionnaire/chat-questionnaire.tsx";
import { ChatWidget } from "@/ui/chat-widget/chat-widget.tsx";

import PaperBadge from "../ui/badge/badge.paper.tsx";
import PaperButton from "../ui/button/button.paper.tsx";
import PaperChatComposer from "../ui/chat-composer/chat-composer.paper.tsx";
import PaperReceiver from "../ui/chat-message/chat-message-receiver.paper.tsx";
import PaperSender from "../ui/chat-message/chat-message-sender.paper.tsx";
import PaperQuestionnaireOption from "../ui/chat-questionnaire/chat-questionnaire-option.paper.tsx";
import PaperQuestionnaireTile from "../ui/chat-questionnaire/chat-questionnaire-tile.paper.tsx";
import PaperQuestionnaire from "../ui/chat-questionnaire/chat-questionnaire.paper.tsx";
import PaperWidgetActions from "../ui/chat-widget/chat-widget-actions.paper.tsx";
import PaperWidgetBody from "../ui/chat-widget/chat-widget-body.paper.tsx";
import PaperWidgetCaption from "../ui/chat-widget/chat-widget-caption.paper.tsx";
import PaperWidgetHeader from "../ui/chat-widget/chat-widget-header.paper.tsx";
import PaperWidgetMedia from "../ui/chat-widget/chat-widget-media.paper.tsx";
import PaperWidgetRail from "../ui/chat-widget/chat-widget-rail.paper.tsx";
import PaperWidget from "../ui/chat-widget/chat-widget.paper.tsx";
import { compareCases, compareDrawing, mount, Report, SCHEMES, wide, type Case } from "./paper-harness.tsx";

beforeAll(() => page.viewport(1600, 900));

const PICTURE = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="40" height="30"><rect width="40" height="30" fill="orange"/></svg>')}`;
const TEXT = "A grid is a working method. It decides the things that should not be decided twice, and leaves the rest open.";
const ink = (scheme: string, role = "primary") => (scheme === "dark" ? `var(--ui-dark-text-${role})` : `var(--ui-text-${role})`);
const square = (key: string) => <div key={key} style={{ flexShrink: 0, width: 64, height: 64 }}><img src={PICTURE} alt="" style={{ display: "block", width: "100%", height: "100%", objectFit: "cover" }} /></div>;

/** Keyboard focus, so the ring that only a keyboard shows is drawn. */
async function focusOn(element: HTMLElement) {
  await userEvent.keyboard("{Tab}");
  element.focus();
}

describe.each(SCHEMES)("Chat widget in %s", (scheme) => {
  const paragraph = (text: string, key = "text") => <p key={key} style={{ margin: 0, fontFamily: "var(--ui-font-body)", fontSize: "var(--ui-text-body-md)", lineHeight: "var(--ui-text-body-md-leading)", letterSpacing: "var(--ui-text-body-md-tracking)", fontWeight: "var(--ui-text-body-md-weight)" as never, color: ink(scheme) }}>{text}</p>;

  test("a draft, a picture and its rail", async () => {
    await compareCases(
      scheme,
      [
        {
          name: "draft",
          real: wide(
            <ChatWidget>
              <ChatWidget.Header name="LinkedIn post" icon={<FileText />} chip={<Badge>Draft</Badge>} />
              <ChatWidget.Body scrollLabel="Draft"><p>{TEXT}</p><p>{TEXT}</p></ChatWidget.Body>
              <ChatWidget.Actions end={<Button variant="ghost" isIconOnly aria-label="Copy" icon={<Copy />} />}><Button variant="secondary">Copy</Button><Button variant="secondary">Edit</Button></ChatWidget.Actions>
            </ChatWidget>,
            480,
          ),
          paper: wide(
            <PaperWidget scheme={scheme}>
              {[
                <PaperWidgetHeader key="header" scheme={scheme} icon={<FileText size={16} />} chip={<PaperBadge scheme={scheme}>Draft</PaperBadge>} />,
                <PaperWidgetBody key="body" scheme={scheme}>{[paragraph(TEXT, "a"), paragraph(TEXT, "b")]}</PaperWidgetBody>,
                <PaperWidgetActions key="actions" scheme={scheme} end={[<PaperButton key="copy" variant="ghost" isIconOnly scheme={scheme} icon={<Copy size={16} />} />]} />,
              ]}
            </PaperWidget>,
            480,
          ),
        },
        {
          name: "a name too long, and no actions at the end",
          real: wide(
            <ChatWidget>
              <ChatWidget.Header name="A very long post title that does not fit in here" chip={<Badge>Draft</Badge>} />
              <ChatWidget.Caption>Two sources</ChatWidget.Caption>
              <ChatWidget.Actions><Button variant="secondary">Copy</Button><Button variant="secondary">Edit</Button></ChatWidget.Actions>
            </ChatWidget>,
            280,
          ),
          paper: wide(
            <PaperWidget scheme={scheme}>
              {[
                <PaperWidgetHeader key="header" scheme={scheme} name="A very long post title that does not fit in here" chip={<PaperBadge scheme={scheme}>Draft</PaperBadge>} />,
                <PaperWidgetCaption key="caption" scheme={scheme}>Two sources</PaperWidgetCaption>,
                <PaperWidgetActions key="actions" scheme={scheme} />,
              ]}
            </PaperWidget>,
            280,
          ),
        },
        ...(["square", "story", "portrait", "landscape", "card", "screen"] as const).map((ratio) => ({
          name: `picture ${ratio}`,
          real: wide(
            <ChatWidget>
              <ChatWidget.Media ratio={ratio} overlay={<Badge>2 of 4</Badge>}><img src={PICTURE} alt="" /></ChatWidget.Media>
              <ChatWidget.Rail label="Frames"><li>{square("a")}</li><li>{square("b")}</li></ChatWidget.Rail>
              <ChatWidget.Caption>Two sources</ChatWidget.Caption>
            </ChatWidget>,
            320,
          ),
          paper: wide(
            <PaperWidget scheme={scheme}>
              {[
                <PaperWidgetMedia key="media" src={PICTURE} ratio={ratio} overlay={[<PaperBadge key="count" scheme={scheme}>2 of 4</PaperBadge>]} />,
                <PaperWidgetRail key="rail" scheme={scheme}>{[square("a"), square("b")]}</PaperWidgetRail>,
                <PaperWidgetCaption key="caption" scheme={scheme}>Two sources</PaperWidgetCaption>,
              ]}
            </PaperWidget>,
            320,
          ),
        })),
        { name: "no picture yet", real: wide(<ChatWidget.Media><span /></ChatWidget.Media>, 320), paper: wide(<PaperWidgetMedia src="" />, 320) },
      ],
      300,
    );
  });

  test("a long body, at rest and in focus", async () => {
    for (const state of ["long", "focus"] as const) {
      const keys = Array.from({ length: 12 }, (_, i) => `p${i}`);
      const pairs = await mount(scheme, [
        {
          name: state,
          real: wide(<ChatWidget.Body scrollLabel="Draft">{keys.map((key) => <p key={key}>{TEXT}</p>)}</ChatWidget.Body>, 320),
          paper: wide(<PaperWidgetBody scheme={scheme} state={state}>{keys.map((key) => paragraph(TEXT, key))}</PaperWidgetBody>, 320),
        },
      ]);
      // The fade reads the scroll position in the next frame.
      await new Promise((done) => setTimeout(done, 100));
      if (state === "focus") await focusOn(pairs[0]!.real.querySelector<HTMLElement>('[data-slot="chat-widget-body"]')!);
      const report = new Report();
      compareDrawing(report, pairs[0]!);
      report.done(60);
    }
  });
});

describe.each(SCHEMES)("Chat questionnaire in %s", (scheme) => {
  const QUESTION = "What is this post for?";
  const OPTIONS = [
    { id: "launch", label: "Launch announcement" },
    { id: "hiring", label: "Hiring post" },
    { id: "other", label: "Something else", isHandoff: true },
  ];
  const TILES = ["Minimal", "Bold", "Warm", "Playful", "Quiet"].map((label) => ({ id: label, label, src: PICTURE, alt: "" }));
  const drawnOptions = (value: string[], state: "rest" | "hover" | "focus" = "rest") =>
    OPTIONS.map(({ id, label, isHandoff = false }, i) => (
      <PaperQuestionnaireOption key={id} scheme={scheme} label={label} isHandoff={isHandoff} isSelected={value.includes(id)} isMuted={value.length > 0 && !value.includes(id)} state={i === 0 ? state : "rest"} />
    ));
  const drawnTiles = (value: string[], state: "rest" | "focus" = "rest") =>
    TILES.map(({ id, label }, i) => <PaperQuestionnaireTile key={id} scheme={scheme} label={label} src={PICTURE} isSelected={value.includes(id)} state={i === 0 ? state : "rest"} />);

  test("answers, tiles and the settled question", async () => {
    const cases: Case[] = [
      ...[[], ["launch"]].flatMap((value) => [
        { name: `list ${value}`, real: wide(<ChatQuestionnaire question={QUESTION} options={OPTIONS} value={value} />), paper: wide(<PaperQuestionnaire scheme={scheme} options={drawnOptions(value)} />) },
        {
          name: `several ${value}`,
          real: wide(<ChatQuestionnaire question={QUESTION} options={OPTIONS} mode="multiple" value={value} confirmLabel="Confirm" skipLabel="Skip" onSkipAction={() => {}} />),
          paper: wide(<PaperQuestionnaire scheme={scheme} mode="multiple" skipLabel="Skip" state={value.length ? "rest" : "unanswered"} options={drawnOptions(value)} />),
        },
      ]),
      ...[[], ["Minimal"], ["Minimal", "Warm"]].map((value) => ({
        name: `tiles ${value}`,
        real: wide(<ChatQuestionnaire question={QUESTION} variant="tiles" options={TILES} mode="multiple" value={value} confirmLabel="Use" />),
        paper: wide(<PaperQuestionnaire scheme={scheme} variant="tiles" mode="multiple" confirmLabel="Use" state={value.length ? "rest" : "unanswered"} options={drawnTiles(value)} />),
      })),
      { name: "settled", real: <ChatQuestionnaire question={QUESTION} options={OPTIONS} answer="Hiring post" />, paper: <PaperQuestionnaire scheme={scheme} answer="Hiring post" /> },
    ];
    await compareCases(scheme, cases, 300);
  });

  test.each([
    ["list", "hover", []],
    ["list", "focus", []],
    ["list", "focus", ["launch"]],
    ["tiles", "focus", []],
    ["tiles", "focus", ["Minimal"]],
  ] as const)("%s, %s, chosen: %s", async (variant, state, chosen) => {
    const value = [...chosen];
    const pairs = await mount(scheme, [
      {
        name: `${variant} ${state}`,
        real: wide(variant === "tiles" ? <ChatQuestionnaire question={QUESTION} variant="tiles" options={TILES} value={value} /> : <ChatQuestionnaire question={QUESTION} options={OPTIONS} value={value} />),
        paper: wide(<PaperQuestionnaire scheme={scheme} variant={variant} options={variant === "tiles" ? drawnTiles(value, "focus") : drawnOptions(value, state)} />),
      },
    ]);
    const option = pairs[0]!.real.querySelector<HTMLElement>('[data-slot="chat-questionnaire-option"]')!;
    await (state === "hover" ? userEvent.hover(option) : focusOn(option));
    const report = new Report();
    compareDrawing(report, pairs[0]!);
    report.done(40);
  });
});

describe.each(SCHEMES)("Chat message in %s", (scheme) => {
  const LONG = "Turn the launch notes into a post for the team, and keep it under two hundred words so that people read it.";
  const retry = { onRetryAction: () => {}, retryLabel: "Try again" };

  test("the sent message", async () => {
    await compareCases(
      scheme,
      (["md", "sm"] as const).flatMap((size) => [
        { name: `sent ${size}`, real: wide(<ChatMessage.Sender size={size}>{LONG}</ChatMessage.Sender>, 480), paper: wide(<PaperSender scheme={scheme} size={size}>{LONG}</PaperSender>, 480) },
        { name: `short ${size}`, real: wide(<ChatMessage.Sender size={size}>Yes</ChatMessage.Sender>, 480), paper: wide(<PaperSender scheme={scheme} size={size}>Yes</PaperSender>, 480) },
        {
          name: `pictures ${size}`,
          real: wide(<ChatMessage.Sender size={size} attachments={<>{square("a")}{square("b")}</>}>Yes</ChatMessage.Sender>, 480),
          paper: wide(<PaperSender scheme={scheme} size={size} attachments={[square("a"), square("b")]}>Yes</PaperSender>, 480),
        },
        ...(["sending", "queued", "failed"] as const).flatMap((status) => [
          { name: `${status} ${size}`, real: wide(<ChatMessage.Sender size={size} status={status} statusText="Not sent">Yes</ChatMessage.Sender>, 480), paper: wide(<PaperSender scheme={scheme} size={size} status={status} statusText="Not sent">Yes</PaperSender>, 480) },
          { name: `${status} ${size} again`, real: wide(<ChatMessage.Sender size={size} status={status} statusText="Not sent" {...retry}>Yes</ChatMessage.Sender>, 480), paper: wide(<PaperSender scheme={scheme} size={size} status={status} statusText="Not sent" retryLabel="Try again">Yes</PaperSender>, 480) },
        ]),
      ]),
      300,
    );
  });

  test("the received message", async () => {
    const actions = <Button variant="ghost" isIconOnly aria-label="Copy" icon={<Copy />} />;
    const drawn = [<PaperButton key="copy" variant="ghost" isIconOnly scheme={scheme} icon={<Copy size={16} />} />];
    const ANSWER = "Here is a first draft. It opens with the result, then says what changes for each team.";
    const make = (name: string, real: Partial<ComponentProps<typeof ChatMessage.Receiver>>, paper: Parameters<typeof PaperReceiver>[0]): Case => ({
      name,
      real: wide(<ChatMessage.Receiver {...(real as object)}><p>{ANSWER}</p></ChatMessage.Receiver>, 480),
      paper: wide(<PaperReceiver scheme={scheme} {...paper} />, 480),
    });
    await compareCases(
      scheme,
      [
        make("md", {}, {}),
        make("sm", { size: "sm" }, { size: "sm" }),
        make("hidden actions", { actions, meta: "2 min ago" }, { actions: drawn, meta: "2 min ago" }),
        make("actions", { actions, meta: "2 min ago", isActionsVisible: true }, { actions: drawn, meta: "2 min ago", isActionsVisible: true }),
        make("only meta", { meta: "2 min ago", isActionsVisible: true }, { meta: "2 min ago", isActionsVisible: true }),
        make("streaming", { actions, isStreaming: true, isActionsVisible: true }, { actions: drawn, isStreaming: true, isActionsVisible: true }),
        make("error", { errorText: "The answer stopped early." }, { errorText: "The answer stopped early." }),
        make("error again", { errorText: "The answer stopped early.", ...retry }, { errorText: "The answer stopped early.", retryLabel: "Try again" }),
      ],
      100,
    );
    const [pair] = await mount(scheme, [make("hover", { actions, meta: "2 min ago" }, { actions: drawn, meta: "2 min ago", state: "hover" })]);
    await userEvent.hover(pair!.real.querySelector("p")!);
    const report = new Report();
    compareDrawing(report, pair!);
    report.done(20);
  });
});

describe.each(SCHEMES)("Chat composer in %s", (scheme) => {
  const TYPED = "Turn the launch notes into a post";
  const start = <Button variant="ghost" shape="full" isIconOnly aria-label="Attach" icon={<Plus />} />;
  const drawnStart = <PaperButton variant="ghost" shape="full" isIconOnly scheme={scheme} icon={<Plus size={16} />} />;

  type Real = Partial<ChatComposerProps>;
  type Drawn = Parameters<typeof PaperChatComposer>[0];
  const make = (name: string, real: Real, paper: Drawn): Case => ({
    name,
    real: wide(<ChatComposer label="Message" sendLabel="Send" stopLabel="Stop" placeholder="Ask for anything" layout="inline" {...real} />, 480),
    paper: wide(<PaperChatComposer scheme={scheme} {...paper} />, 480),
  });

  /** The words in the real field are not text on the page: its value, or its placeholder. */
  function compareValue(report: Report, { name, real, paper }: { name: string; real: HTMLElement; paper: HTMLElement }) {
    const field = real.querySelector("textarea")!;
    const value = paper.querySelector<HTMLElement>('[layer-name="Value"]')!;
    const isEmpty = field.value === "";
    const [box, drawn, root, drawnRoot] = [field, value, real, paper].map((element) => element.getBoundingClientRect()) as [DOMRect, DOMRect, DOMRect, DOMRect];
    const shown = getComputedStyle(field);
    const styles = isEmpty ? getComputedStyle(field, "::placeholder") : shown;
    const match = getComputedStyle(value);
    const near = (at: string, a: number, b: number) => report.value(`${name} ${at}`, a.toFixed(1), Math.abs(a - b) < 0.15 ? a.toFixed(1) : b.toFixed(1));
    report.value(`${name} text`, isEmpty ? field.placeholder : field.value, value.textContent ?? "");
    near("text left", box.left + parseFloat(shown.paddingLeft) - root.left, drawn.left - drawnRoot.left);
    near("text right", box.right - parseFloat(shown.paddingRight) - root.left, drawn.right - drawnRoot.left);
    near("text top", box.top + parseFloat(shown.paddingTop) - root.top, drawn.top - drawnRoot.top);
    near("text bottom", box.bottom - parseFloat(shown.paddingBottom) - root.top, drawn.bottom - drawnRoot.top);
    for (const prop of ["color", "fontFamily", "fontSize", "fontWeight", "letterSpacing"] as const) report.value(`${name} text ${prop}`, styles[prop], match[prop]);
    report.value(`${name} text lineHeight`, shown.lineHeight, match.lineHeight);
  }
  const compareComposers = async (cases: Case[], atLeast: number, act?: (real: HTMLElement) => Promise<void>) => {
    const report = new Report();
    for (const pair of await mount(scheme, cases)) {
      await act?.(pair.real);
      compareDrawing(report, pair, { exceptWords: '[layer-name="Value"]' });
      compareValue(report, pair);
    }
    report.done(atLeast);
  };

  test("every state, in both layouts", async () => {
    const cases = (["inline", "stacked"] as const).flatMap((layout) => [
      make(`${layout} empty`, { layout }, { layout }),
      make(`${layout} typed`, { layout, value: TYPED }, { layout, value: TYPED }),
      make(`${layout} slots`, { layout, value: TYPED, startAction: start, endActions: <Badge>Fast</Badge> }, { layout, value: TYPED, startAction: drawnStart, endActions: [<PaperBadge key="fast" scheme={scheme}>Fast</PaperBadge>] }),
      make(`${layout} generating`, { layout, isGenerating: true }, { layout, isGenerating: true }),
      make(`${layout} off`, { layout, isDisabled: true }, { layout, isDisabled: true }),
      make(`${layout} off, typed`, { layout, value: TYPED, isDisabled: true }, { layout, value: TYPED, isDisabled: true }),
      make(`${layout} off, generating`, { layout, isDisabled: true, isGenerating: true }, { layout, isDisabled: true, isGenerating: true }),
      make(`${layout} error`, { layout, value: TYPED, errorText: "Not sent. Try again." }, { layout, value: TYPED, errorText: "Not sent. Try again." }),
      make(`${layout} disclaimer`, { layout, disclaimer: "Check the facts." }, { layout, disclaimer: "Check the facts." }),
      make(`${layout} drop`, { layout, isDropActive: true, dropLabel: "Drop to attach" }, { layout, isDropActive: true }),
      make(`${layout} drop, typed`, { layout, value: TYPED, isDropActive: true, dropLabel: "Drop to attach" }, { layout, value: TYPED, isDropActive: true }),
      make(`${layout} pictures`, { layout, attachments: <>{square("a")}{square("b")}</> }, { layout, attachments: [square("a"), square("b")] }),
    ]);
    await compareComposers(cases, cases.length * 25);
  });

  test("several lines", async () => {
    const value = [TYPED, TYPED, "And keep it short"].join("\n");
    await compareComposers([make("lines", { layout: "stacked", value }, { layout: "stacked", value })], 25);
  });

  test.each(["inline", "stacked"] as const)("%s in focus", async (layout) => {
    for (const errorText of ["", "Not sent."]) {
      await compareComposers([make(`${layout} focus`, { layout, value: TYPED, ...(errorText ? { errorText } : {}) }, { layout, value: TYPED, errorText, state: "focus" })], 25, (real) => focusOn(real.querySelector("textarea")!));
    }
  });
});
