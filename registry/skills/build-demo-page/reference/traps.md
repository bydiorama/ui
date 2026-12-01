# Demo page traps

| Trap | Rule |
| --- | --- |
| A 0.5px border on a fixed-height row | CSS adds the border to the box — a 124px row became 125–126px — while Figma draws an inside stroke within it (check the stroke's alignment in whatever tool drew it). Draw the hairline as an inset `outline` (negative `outline-offset`) or an inset `box-shadow` so the row keeps the design's height |
| Tooltips cropped inside a scrolling column | Flip them below (`.t-tt--below`) where the top would clip |
| The native caret in a slowed render | It blinks in real time, so at ×8 slow-down it flickers. `caret-color: transparent` in demo mode plus a drawn caret |
| Overflowing typed text | Scroll the field with the text and fade the left edge; a static line reads broken |
| A canned assistant reply | Match keywords (`includes("skip")`), or the typed question gets the fallback answer |
| `color-mix` of two tokens in Paper | Collapses; only `color-mix(var(--x) N%, transparent)` survives |
| A glow or halo that ends in a hard rectangle | A blurred layer that spreads past a scroll container (`overflow: auto` clips both axes) is cut flat. Walk the ancestors for `overflow`/`contain` and measure the room — the chat pill had 4px to its left. Paint the glow INSIDE the element's own box with radial gradients that fade to transparent; then nothing can clip it and no `filter` is needed |
| An effect class that sets `position: relative` | It silently overrides an absolutely positioned host — the generated event dropped out of its 11:30 slot into the grid's flow and was invisible until the class came off. Scope it: `.gen-host:not(.ev)` |
| A measured width written back as CSS | The renderer scales the stage (`__STAGE_SCALE = 2`), so `getBoundingClientRect()` returns twice the layout size. A text morph that set `width` from it doubled its box in every rendered video — the label and note ran out of the banner — while the browser at 1× looked fine. Use `offsetWidth`/`offsetHeight` for anything written back to styles, or divide by the stage scale; probe overflow AT the render scale |
| A row that grows to the wrong height | `scrollHeight` counts the overflow of absolutely positioned children — the generating layer's blurred blobs reach far below the row, so it grew to almost twice its height. Measure with decorative layers hidden, then restore them; check the height every frame, not at rest |
| A figure that does not follow the data | The hero's "to yourself" was a literal per state, so a task added from the chat left it untouched. Derive every summary figure from state (`updateHero()`), and call it from every flow that changes the day |
| A halo or wash under text | Measure the ink against the effect's STRONGEST stop, not the plain surface: `--ink-muted` was 8.2:1 on the pill and 4.02:1 on the halo peak. Cap the stop alpha to keep ≥ 4.5:1 |
| Resetting by cancelling `document.getAnimations()` | With the CDP Animation domain on (the renderer needs it for ×8), Chromium dropped finished, filled, unreferenced WAAPI animations from the list (127 → 6) while their effects stayed applied. The reset missed them, and the loop ended on the overview (seam 5.08). Keep your own registry of every `Animation` and cancel that |
| A `requestAnimationFrame` tween | It runs at real speed against ×8-slowed CSS and timers. Drive motion with CSS/WAAPI, or divide the tween's clock by `__SLOW` (the reference's `clock()`) |
| A shared-element flight with an even crossfade | It reads as a double exposure: "Three things" and "You have" legible on top of each other. The ghost fades 12–45 % (blur 3 px), the arrival resolves 40–80 %, and the source frame washes out at once, so the lifting copy reads against a dimmed original |
| Feedback appended after the last scroll | The reply's *In your calendar at 11:30* was appended below the thread's fold and never showed. Scroll after appending feedback, and check on the contact sheet that it is inside the focus box |
