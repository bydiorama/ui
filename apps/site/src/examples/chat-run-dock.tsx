import { useState } from "react";
import { ChatRunDock, type ChatRun } from "@/ui/chat-run-dock";
import { Button } from "@/ui/button";

const initialRuns: ChatRun[] = [
  {
    id: "draft",
    name: "Project draft",
    activity: "Checking the layout",
    elapsed: "12s",
    value: 2,
    max: 3,
  },
  {
    id: "images",
    name: "Image set",
    activity: "Cropping the covers",
    elapsed: "4s",
    value: 1,
    max: 4,
  },
];
export function Example() {
  const [runs, setRuns] = useState(initialRuns);
  return (
    <div className="specimen-stack w-full">
      <ChatRunDock
        className="mx-0 w-full"
        aria-label="Active preview runs"
        runs={runs}
        onStopAction={(id) => setRuns((current) => current.filter((run) => run.id !== id))}
        stopLabel={(run) => `Stop ${run.name}`}
      />
      {runs.length === 0 ? (
        <>
          <p role="status">All runs stopped</p>
          <Button variant="outline" onClick={() => setRuns(initialRuns)}>
            Restart preview
          </Button>
        </>
      ) : null}
    </div>
  );
}
