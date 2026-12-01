# Write the geometry contract (ADR 0019, ADR 0032)

An exported PNG is evidence of approval, not a value. The layout an item must
produce is its geometry contract, `registry/<kind>/<item>/<item>.geometry.json`,
where `check:design-spec` and the geometry browser test both read it. Each
case's `contract` holds the numbers: container size, padding, used border,
radius, each child's box, and the four `gaps`. The contract is the source; a
sheet is one way to arrive at the numbers, and the arithmetic of the tokens is
another (track = border + padding + child + padding + border).

When the numbers come from a sheet, record where in `provenance` (`tool`,
`url`, `artboard`, `extracted`) and each case's `nodes`, so they can be
re-measured. Neither is required, and neither makes the sheet the authority.
The calls, for Paper:

```js
get_computed_styles({ nodeIds: [container, ...children] })  // declared: padding, radius, gap
get_node_info({ nodeId: container })                        // laid-out rect + worldX/worldY
get_children({ nodeId: container })                         // each child's worldX/worldY
```

**First check the coordinates are real.** `get_node_info` does not always have
them: on a hug-content auto-layout frame it returns the ARTBOARD origin for the
container and for every child alike, with `height: 0` — the layout has not been
resolved at the point the API answers. Three children reporting identical
`worldX`/`worldY` is that failure, not three children stacked at a point. A
child with an explicit `width`/`height` reports its real box, which is why the
same call can be trustworthy for a media frame and useless for the row above it.

When the coordinates are absent, say so and derive nothing. An arithmetic claim
built on a fabricated position is worse than "not measured": the geometry gate
will happily encode it, and the browser test will then fail against the render
for a reason nobody can find. Screenshot at `scale: 2` to reason about the
layout, verify what you CAN verify with `get_computed_styles`, and write the
spec only for the nodes whose boxes the API actually returned.

| Trap | Rule |
| --- | --- |
| Reading `x`/`y` as the offset from the frame | They are relative to the **padding box**; `worldX`/`worldY` are relative to the **border box**. On a 1.5px border the two disagree by exactly that, and the DISAGREEMENT is the most useful number on the sheet: a child reporting `x: 12` at a world delta of 13.5 is telling you the border is 1.5 and the padding is 12. Always subtract world coordinates; use `x`/`y` only to cross-check what the border is. |
| Transcribing `padding` as the gap | `gaps` come from **world coordinates** — container border box to the union of the children. A gap copied from the styles panel checks the author's arithmetic against itself and can never fail. |
| Trusting `worldX` on a hug-content frame | It is the artboard origin, not a position. Check that siblings differ before subtracting them. |
| Recording the declared border | Record the **used** width. Paper's canvas snaps `1.5px` to 1px at DPR 1, exactly as Chromium does, and it is the difference between a sheet that adds up and one that appears to be 1px out. |
| A frame with a typed height | Paper stretches children to fill it, so the height becomes a SECOND author of the inset and the two agree only by accident. Try removing it first — `height: fit-content` and see whether the parts add up — before reaching for a `deviation`. Chat Composer's frame was typed 56px over a padding that declares 58: the horizontal gap, which nothing else authored, was 13.5, and the vertical was 12. A deviation records a disagreement that is INTENDED; this was Tabs' defect with a different number. |
