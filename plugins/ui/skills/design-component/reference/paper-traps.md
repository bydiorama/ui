# Paper traps

| Trap | Rule |
| --- | --- |
| `--ui-*` set on a frame, children unchanged | Custom properties do not cascade in Paper. Dark needs explicit values, applied per node |
| `--ui-bg-emphasis` for a selected chip, segment or row | The chosen item in a set is `--ui-bg-selected`, as Tabs draws it. Emphasis is a filled action; only the single primary action in a view gets a filled accent (`polish-interface` 18) |
| An invented shadow | Paper has no shadow token type, so paste the resolved `--ui-shadow-*` value and put the role in the layer name — that name is the only record the implementer gets |
| Reading dark values off the Paper token list | It is light-only. Resolve from `packages/tokens` (§ 2) |
| Hover and selected drawn from `--ui-bg-hover` and `--ui-bg-selected` | Identical in light (`#EDE8E3`). Two states that must differ and don't = a missing token, not a design choice |
| A 2px accent edge on its own subtle tint | `--ui-bg-accent` is a *light* blue; on `--ui-bg-accent-subtle` it vanishes. `--ui-bg-accent-legible` exists for this |
| A role reused on a ground it was never chosen against | A token is legible against the surface its own component sits on, and nowhere by default. `--ui-border-subtle` measures 1.21:1 on `bg-sunken` — a Dot Pattern drawn with it is invisible, and the sheet still passes every sweep because the value is a legal role. Compute the ratio against the ACTUAL ground before deciding it works, then put the number in the annotation |
| "It looks invisible" left in an annotation | A perceptual claim in a contract is the thing the next person cannot check. Replace it with the ratio and the ground — *"1.21:1 on bg-sunken, so this sheet draws it at border-default (1.76:1)"* — and, when the fix belongs to the other component, say whose doc it is |
| The dark card put on `--ui-bg-base` | It is the page ground in dark. On `bg-surface` the hover/pressed ramp is monotonic; on `bg-base` it straddles (§ 6) |
| A cloned full-width block dropped into a padded frame | `flexShrink: 0` children overflow the padding silently. Recompute the width against the container's **content** box |
| A gutter of labels beside a table | Row pitch is the declared height (border-box); the spacer must be container border + header + its border. Screenshot and trace the lanes |
| Rewriting HTML to change one row | `duplicate_nodes` → `descendantIdMap` → one batched `update_styles` + `set_text_content` |
| Editing the artboard the user linked | It is reference. New artboard, distinct name |
| A state drawn in light only | Half a spec. The dark half is where the ramp bugs are |
| Judging a hairline or a 2px edge from a 1x screenshot | `scale: 2`, or you will "fix" something that was already right |
| A value on the sheet that is not a token | It is a design bug by the time it reaches `add-component`. Either it is a role, or it is a **new** role you name and flag |
| A screenshot of a section that comes back on BLACK | Nothing is wrong. A frame with no fill is transparent, and `get_screenshot` backs transparency with black — so `text-primary` labels look like they have vanished. Screenshot the ARTBOARD to judge colour; sections are for layout |
| `get_screenshot` returning nothing at all, repeatedly | **Check the active page first.** Paper renders only the page that is open, so every screenshot of a node on any other page comes back empty — including a page YOU were working on a moment ago, because the user (or your own `open_file`) can move the cursor. `get_basic_info` names the active page; `open_file({ pageId })` fixes it in one call. Only once the page is right is the other cause in play: an artboard too tall to render (roughly 3–4k px and up), which is not transient and not worth retrying — capture the sections instead, and say in the handoff that the whole board was never seen in one frame |
| A node that reads as 0×0, or children all reporting the artboard origin | Same root cause as the blank screenshot when it is page-related: an inactive page measures as nothing. If the page IS active, it is the hug-content limitation in § 8 — not a broken layout. Never "fix" a layout on this evidence |
| A dashed line to mean "before", "secondary" or "placeholder" | Strokes are solid (a codified decision). Distinguish with a lighter role or a thinner weight; an empty slot is a fill. The Fade sheet's ramp plot was drawn with a dashed "linear" line and had to be redrawn |
| A gradient that does not appear | Paper takes `background-image: linear-gradient(…)` and ignores `radial-gradient` silently. A fade under a header, or over a clipped block, works and is worth drawing; a dot grid or any repeating pattern does NOT — draw that as an SVG (`<path>` of circles) or clone the real `DotPattern`. Both failures report success |
| A cloned overlay landing as a thin strip | The source was `position: absolute` inside a phone frame; cloned into a flex column it leaves the flow and the column collapses under it. Set `position: relative` and an explicit width/height on the clone |
| Cloning a specimen by the layer name that sounds right | Open it first. "Nav Rail Level 2" was an agent-history rail in one place and a collapsed rail in another, and both captions were written before either was looked at |
| A specimen painted `bg-surface` on a `bg-base` artboard | Invisible. Give it a `radius-md` frame with a `border-subtle` hairline — the sheet is documentation, so a boundary that does not exist in the product is allowed here |
| An icon drawn by hand because it was quicker | It is a lie in a contract: close enough to approve, not what renders. Extract it (**`griddy-icons-in-paper`**) |
| A mid-transition ink drawn as `color-mix()` | The canvas does not render `color-mix()`: the Tabs motion sheet's in-between inks came out near-black in dark. Compute the mix yourself in OKLab (what a browser interpolates a colour transition in) and set the resolved hex on that frame |
| A remote-MCP screenshot that looks dark, washed out or in the wrong face | The remote renderer does not resolve `var(--ui-*)` or load Aspekta. Judge colour and type in the desktop app, and never commit a remote export to `design/` — it is evidence of nothing |
| An icon layer left called `SVG` | The glyph's identity is gone — path data is unreadable, so the layer name is the only record, and recovering it means matching 1159 candidates by eye. The implementer guesses instead, which is the decision the sheet existed to make |

## Assets that will not download

- **An asset URL that will not download is not a reason to redraw the asset.**
  Cloud sessions often cannot reach a design tool's asset host — Figma's MCP
  asset URLs return 403 there — so get the bytes back AS TEXT through a tool
  call instead. Vectors: in Paper, `get_jsx` on the SVG node returns its
  markup; in Figma, `use_figma` running
  `await node.exportAsync({ format: "SVG_STRING" })` returns the SVG source.
  Rasters: `get_screenshot` of the node (Figma: with `enableBase64Response`),
  saved to disk, then cropped to the asset's box with a script. Never retype
  base64 or path data by hand — one transposed character is a different
  image that still renders.

## The sweep

Each query must come back empty before a sheet is done; each is a defect that
shipped on a sheet that looked finished.

```js
find_nodes({ nodeId, filters: [{ styleName: "font-family", styleValue: "system-ui, sans-serif" }] })
find_nodes({ nodeId, filters: [{ styleName: "font-family", styleValue: "*Mono*" }] })
find_nodes({ nodeId, filters: [{ styleName: "font-size",   styleValue: "11px" }] })   // and 10px
find_nodes({ nodeId, filters: [{ styleName: "border-radius", styleValue: "6px" }] })  // and 2px, 3px
find_nodes({ nodeId, filters: [{ styleName: "*border*style*", styleValue: "dashed" }] }) // and dotted
```

**No dashed or dotted lines, ever** — a codified decision, not a taste call.
That covers borders, rules, legend swatches and SVG strokes (no
`stroke-dasharray`). A line that must read as secondary is a lighter role
(`--ui-border-default` beside a `--ui-text-primary` one), never a dash. The
search above does not see an SVG's `stroke-dasharray`, so check every SVG you
wrote by eye at `scale: 2`.

Then `find_nodes` for `box-shadow: *` and check every hit against a resolved
`--ui-shadow-*` value.
