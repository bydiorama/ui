# Capture a still

Paths below are relative to the [render skill](../SKILL.md). For a timed
page, capture the chosen state with `scripts/still.mjs` and frame it with
`scripts/still.py`. Without Node, `scripts/python/still.py PAGE OUT.png --at T`
captures and frames in one step; `T` is **film** time. For a seekable page,
skip the timers and use the seek procedure below.

## 1 · Pick the moment from a contact sheet

Pull 8 evenly spaced frames per clip (`ffmpeg -ss t`) into one strip per
clip, stack the strips, and choose the frame where the clip's intent is fully
visible — not mid-transition:

| Clip intent | Moment |
| --- | --- |
| An action (block, tick, add) | the settled result **with its feedback**, e.g. the toast |
| A counter or morph | the changed value, fully landed |
| A reveal (accordion, tooltip, hover) | fully open |
| A conversation | the complete reply, before the loop fade begins |
| A composition | the richest state: recap open, a task ticked |

Record the video time `t`. The page time is `t × slow − 0.3s`, because the
renderer starts the run 300ms after the screencast.

Prefer a `t` **inside a static hold** of the capture: a gap of ≥ 0.1 s in
the frame log (see [video cadence](video.md#batch)). Nothing is moving there, so the
still cannot catch a blend, and a few hundred ms of timer drift at ×8 changes
nothing.

When the brief comes with an example frame, match it. Its focus proportion
tells you the framing (an example hero at ~48 % width of 4:3 was exactly the
60 % rule at 1600×1200), and its state tells you the moment.

## 2 · Capture

Same init script as the video renderer (slowed `setTimeout`, stage scale 2,
`__LIGHT`, `__COMPOSE`), then:

```js
page.evaluate(() => runSnippet(name));          // do NOT await
await page.waitForTimeout(t * 8 * 1000 - 300);
await cdp.send("Animation.setPlaybackRate", { playbackRate: 0 }); // freeze transitions
await page.evaluate(() => { cursor.style.transition = "none"; cursor.style.opacity = "0"; });
await page.screenshot({ path });                // PNG, lossless
```

Hide the cursor: in a still it reads as a screenshot of someone mid-click.
The hover state it caused (tooltip, fanned avatars) stays.

## 3 · Frame

Use the video's framing math at 2× (2048×1536 landscape, 1728×2160 portrait),
with numpy rather than per-pixel Python loops:

- Crop the window with **`np.pad(mode="edge")`** where it leaves the capture.
  A flat black fill left a visible band at the top of a dark still.
- Use the [clip’s mask](video.md#framing-a-snippet-composepy), scaling the
  blur and radius × 2. The Python tools share this math in `common.py`.
- Compositions: resize only; the vignette is already on the ground.

## 4 · Verify

Test two stills (one light, one dark) before the batch. Then sample pixels
across every boundary that could band (frame edge, padded edge), and look at
each still. Name them like their videos, with the 2× size:
`daylight-<clip>[-light]-2048x1536.png` (or `-3200x2400.png` for a
1600×1200 clip).

## Traps

| Trap | Rule |
| --- | --- |
| Grabbing the still from the mp4 | 1×, compressed, cursor baked in. Re-render |
| Screenshot during a transition | Freeze with `playbackRate: 0` first; screenshotting a 3504px viewport takes long enough to catch a blend |
| Waiting the clip's real duration | Remember the ×8: a 15s-in moment is a 2-minute wait. Batch in the background |
| One still per clip, by the clip's start frame | The first frame is the loop's resting state — usually the least telling |


## Seekable pages

If the page exposes `seek(seconds)`, await `ready` and font loading, seek
straight to the chosen film time, hide the cursor, then capture lossless PNG
at DPR 2. No wall-time multiplier is needed. Use exactly the same composition
as the video. Decoded MP4 frames are review evidence, not masters.
