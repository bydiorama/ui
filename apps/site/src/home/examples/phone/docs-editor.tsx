import { cn } from "@/lib/cn";
import { Button } from "@/ui/button";
import { Card } from "@/ui/card";
import { StatusMatrix } from "@/ui/status-matrix";

import { ORIGINAL, PROMPTS, SUGGESTION } from "../docs-editor";
import { useExampleFx } from "../use-example-fx";
import { PhoneComposer } from "./composer";
import { PhoneHeader, PhoneScreen } from "./parts";

const HEADING = "text-[20px] leading-7 font-bold tracking-tight";
const BODY = "text-[15px] leading-[25px] tracking-tight text-ink-secondary";

export default function PhoneDocsEditor() {
  const fxs = useExampleFx();
  return (
    <PhoneScreen>
      <PhoneHeader title="Payment reminders" titleEnd={<span className="shrink-0 text-label-sm text-warning">Draft</span>}>
        <Button variant="primary" shape="full" className={cn("text-label-md leading-flat", fxs.primary)}>Publish</Button>
      </PhoneHeader>

      <div className="flex min-h-0 flex-1 flex-col gap-md overflow-clip px-lg pt-sm">
        <p className={HEADING}>Set a schedule</p>
        <p className={cn(BODY, "shrink-0 rounded-md bg-accent/20 px-2.5 py-1.5 text-ink-primary ring-hairline ring-edge-focus ring-inset")}>
          {ORIGINAL}
        </p>
        <Card className={cn("shrink-0 gap-2.5 bg-surface p-3.5", fxs.card)}>
          <div className="flex items-center gap-sm">
            <StatusMatrix status="done" size="sm" isHeld />
            <p className="text-label-sm text-ink-muted">Suggested rewrite</p>
          </div>
          <p className="text-body-md">{SUGGESTION}</p>
          <div className="flex flex-wrap items-center gap-sm">
            <Button variant="secondary" className="px-2.5 text-ink-primary">Replace</Button>
            <Button variant="secondary" className="px-2.5 text-ink-primary">Insert below</Button>
            <Button variant="ghost" className="px-2.5 text-ink-muted">Discard</Button>
          </div>
        </Card>
        <p className={cn(HEADING, "shrink-0 pt-sm")}>Write the message</p>
        <p className={cn(BODY, "shrink-0")}>
          Each step has its own message. Keep the first one short and friendly; most late payments are an oversight.
        </p>
        <p className={cn(BODY, "shrink-0")}>
          The second reminder can be firmer. It names the amount, the due date and the days overdue, and it always ends
          with the link to pay.
        </p>
      </div>

      <div className="flex shrink-0 flex-col gap-sm border-t border-edge-subtle bg-surface pt-sm pb-md">
        {/* The prompts run off the right edge, as a row that scrolls does. */}
        <div className="flex gap-1.5 overflow-clip px-md">
          {PROMPTS.map((prompt) => (
            <Button key={prompt} variant="secondary" shape="full" className="text-ink-primary">{prompt}</Button>
          ))}
        </div>
        <div className="px-md">
          <PhoneComposer label="Ask about this page" />
        </div>
      </div>
    </PhoneScreen>
  );
}
