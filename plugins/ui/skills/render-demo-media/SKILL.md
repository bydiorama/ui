---
name: render-demo-media
description: Export a scripted demo page as looping video or lossless PNG stills. Use when recording a UI walkthrough, making a poster or thumbnail, or checking a clip’s framing, cadence or loop seam.
---

# Render demo videos and stills

Start with a scripted page. If you have only a design, use
[build-demo-page](../build-demo-page/SKILL.md) first. Agree on the crop, theme
and output size before starting a batch. A still uses the same composition
as its clip but is a fresh, cursor-free PNG, not a decoded video frame.

| Deliverable | Choose a capture path |
| --- | --- |
| Looping video | [Video guide](reference/video.md): use `scripts/render-seek.mjs` for pages with `seek(seconds)`; otherwise capture a slowed walkthrough or snippet and retime it. |
| Poster, thumbnail or article still | [Stills guide](reference/stills.md): pick a settled beat with visible feedback, freeze the page and capture at 2×. |

## Toolchain

Script paths are relative to this skill. Run the Node captures from a project
with Playwright installed. Encoding video needs ffmpeg. The frame and mask
scripts also use Python and Pillow (plus numpy for stills).

For a scripted walkthrough on a machine without Node or system ffmpeg, use
the standalone Python tools in `scripts/python/`:

```sh
python3 -m venv ~/.cache/ui-motion/venv
V=~/.cache/ui-motion/venv/bin
"$V/pip" install playwright pillow numpy imageio-ffmpeg
"$V/python" -m playwright install chromium
```

Use that interpreter for `render.py` → `encode.py` → `check.py` (video) or
`still.py --at` (film time in seconds). Pass `--help` to a script for its
page, output and framing arguments. Capture frames into a dedicated scratch
directory; the renderer replaces it.

## Handoff

1. Test one composition before rendering the set. Keep the page fixed during
   a batch: each capture loads it afresh. If it changes, record which exports
   to redo.
2. Inspect each clip at even intervals **and** at action/feedback beats.
   Report the measured loop seam, cadence and any unchecked states. Inspect
   stills at delivery resolution for clipping, bands and cursor remnants.
3. Keep the storyboard, editable page and reproduction commands with the job.
   Keep finished media, not raw captures, under its git-ignored `exports/`
   (`videos/`, `stills/`, `contact-sheets/`, `reports/`). Name files with
   the clip, scheme and dimensions, e.g. `daylight-reply-light-1024x768-60fps.mp4`.
