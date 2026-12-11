import type { ReactElement } from "react";

import { ChatComposer } from "@/ui/chat-composer";

/** The composer at a phone field's 48px: its own 56, less 4 above and below. */
export function PhoneComposer({ label, startAction }: { label: string; startAction?: ReactElement }) {
  return (
    <ChatComposer
      label={label}
      placeholder={`${label}…`}
      sendLabel="Send"
      stopLabel="Stop"
      className="[&_[data-slot=chat-composer-frame]]:h-12 [&_[data-slot=chat-composer-frame]]:px-sm [&_[data-slot=chat-composer-frame]]:py-0"
      {...(startAction ? { startAction } : {})}
    />
  );
}
