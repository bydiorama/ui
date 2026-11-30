import { useState } from "react";
import { ChatTasks, type ChatTask } from "@/ui/chat-tasks";
import { Button } from "@/ui/button";

const labels = [
  { id: "brief", label: "Read the brief" },
  { id: "draft", label: "Draft the layout" },
  { id: "review", label: "Review the details" },
];

export function Example() {
  const [step, setStep] = useState(1);
  const isComplete = step >= labels.length;
  const tasks: ChatTask[] = labels.map((task, index) =>
    index < step
      ? { ...task, status: "done" }
      : index === step
        ? { ...task, status: "current" }
        : { ...task, status: "pending" },
  );
  return (
    <div className="specimen-stack w-full">
      <ChatTasks
        status={isComplete ? "complete" : "running"}
        label="Build the project"
        count={`${Math.min(step + 1, labels.length)} of ${labels.length}`}
        className="w-full"
        statusLabels={{
          done: "Done",
          current: "In progress",
          pending: "Pending",
        }}
        tasks={tasks}
      />
      <Button variant="outline" onClick={() => setStep(isComplete ? 0 : step + 1)}>
        {isComplete ? "Start again" : "Finish this step"}
      </Button>
    </div>
  );
}
