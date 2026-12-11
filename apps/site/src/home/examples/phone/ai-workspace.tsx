import { ChevronRight, Plus } from "griddy-icons";

import { cn } from "@/lib/cn";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { Card } from "@/ui/card";
import { ChatMessage } from "@/ui/chat-message";
import { ChatProgress, type ChatProgressStep } from "@/ui/chat-progress";

import { useExampleFx } from "../use-example-fx";
import { PhoneComposer } from "./composer";
import { PhoneHeader, PhoneScreen } from "./parts";

const STEPS: ChatProgressStep[] = [
  { id: "read", label: "Read invoices/table.tsx and the filter store", status: "done" },
  { id: "export", label: "Added exportCsv with locale-aware dates", status: "done" },
  { id: "suite", label: "Ran 18 tests, all passed", status: "done" },
];

export default function PhoneAiWorkspace() {
  const fxs = useExampleFx();
  return (
    <PhoneScreen>
      <PhoneHeader title="Add CSV export to invoices" />

      <div className="flex h-10 shrink-0 items-center gap-sm border-y border-edge-subtle px-lg">
        <Badge intent="warning">Needs review</Badge>
        <span className="min-w-0 flex-1 truncate text-body-sm font-regular text-ink-muted">3 files changed</span>
        <span className="flex gap-sm text-label-sm tabular-nums">
          <span className="text-success">+86</span>
          <span className="text-danger">−4</span>
        </span>
        <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-ink-muted" />
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-lg overflow-clip p-lg">
        <ChatMessage.Sender className="[--ui-chat-message-bubble-max-width:100%]">
          Add a CSV export to the invoices table. Respect the active filters, and use the client&apos;s locale for dates.
        </ChatMessage.Sender>

        <ChatProgress
          form="steps"
          label="Add a CSV export"
          steps={STEPS}
          isComplete
          receiptText="Worked for 2 min 14 s"
          expandLabel="Show the steps"
          defaultIsOpen
          // A step without a duration still keeps the clock's 40px lane,
          // which at this width wraps the labels for nothing.
          className="[&_[data-slot=chat-progress-clock]:empty]:hidden"
        />

        <ChatMessage.Receiver>
          <p>
            The export is ready. It writes the rows you can see, in the order you sorted them. One decision is yours:
            amounts are exported as plain numbers, so spreadsheets can sum them.
          </p>
        </ChatMessage.Receiver>

        <Card surface="outlined" className={cn("shrink-0 gap-md bg-surface p-lg", fxs.card)}>
          <div className="flex flex-col">
            <p className="text-body-md leading-[22px] font-bold">Merge 3 files into main?</p>
            <p className="text-body-sm leading-[18px] font-regular text-ink-muted">Nothing is merged until you approve.</p>
          </div>
          <div className="flex flex-col gap-sm">
            <Button variant="primary" isFullWidth className={fxs.primary}>Approve and merge</Button>
            <Button variant="secondary" isFullWidth className="text-ink-primary">Request changes</Button>
          </div>
        </Card>
      </div>

      <div className="shrink-0 px-md pt-sm pb-md">
        <PhoneComposer
          label="Reply to the agent"
          startAction={<Button variant="ghost" shape="full" isIconOnly aria-label="Attach a file" icon={<Plus />} />}
        />
      </div>
    </PhoneScreen>
  );
}
