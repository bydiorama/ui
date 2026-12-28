import { useState } from "react";
import { AspectRatio } from "@/ui/aspect-ratio";
import { MediaToggle } from "@/ui/media-toggle";

// A drifting gradient stands in for the background video. With a real one,
// pass its ref as `target` and the toggle plays and pauses it for you.
export function Example() {
  const [isPaused, setIsPaused] = useState(true);
  return (
    <AspectRatio ratio="screen" className="w-full max-w-[28rem]">
      <div className="specimen-loop size-full" data-paused={isPaused || undefined} />
      <MediaToggle
        isPaused={isPaused}
        onPausedChange={setIsPaused}
        playLabel="Play background"
        pauseLabel="Pause background"
        className="absolute end-lg bottom-lg"
      />
    </AspectRatio>
  );
}
