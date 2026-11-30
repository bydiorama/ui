import { useEffect, useState } from "react";
import { ChatComposer } from "@/ui/chat-composer";

export function Example() {
  const [value, setValue] = useState("");
  const [message, setMessage] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  useEffect(() => {
    if (!isGenerating) return;
    const reply = setTimeout(() => setIsGenerating(false), 2400);
    return () => clearTimeout(reply);
  }, [isGenerating]);
  return (
    <div className="specimen-stack w-full">
      <ChatComposer
        label="Message the assistant"
        placeholder="Describe your next project…"
        sendLabel="Send message"
        stopLabel="Stop response"
        value={value}
        onValueChange={setValue}
        isGenerating={isGenerating}
        onSubmitAction={(text) => {
          setMessage(`Sent: ${text}`);
          setValue("");
          setIsGenerating(true);
        }}
        onStopAction={() => {
          setIsGenerating(false);
          setMessage("Response stopped");
        }}
      />
      <p className="text-caption text-ink-muted" role="status">
        {message || "Write a message to try the composer."}
      </p>
    </div>
  );
}
