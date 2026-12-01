# transitions.dev snippets

**Source:** the transitions.dev skills by Jakub Antalik,
<https://github.com/Jakubantalik/transitions.dev/tree/main/skills>. Follow
[animate-app-interactions](../../animate-app-interactions/SKILL.md) for local
installation, attribution and the rules against redistribution. Then choose:

| Skill | Use it for |
| --- | --- |
| `transitions-dev` | the `t-*` CSS transitions and their motion tokens: card resize, number pop-in, text and icon swaps, avatar hover, tooltip, text reveal, accordion, toast, checkbox, thinking states, streaming text and more |
| `transitions-polish` | tuning motion that already exists against the token scale (duration, distance, scale, blur, easing), plus open/close and hover in/out asymmetry, stagger and delay |
| `transitions-ui-generation` | an "agent is generating this" reveal: a dotted wireframe measured from the element, then the real UI behind a scan line |

The reference pages keep the snippets they use inline, marked `transitions.dev`,
as part of the demo. Preserve the credit; do not extract a shared motion pack.

Use them verbatim where they fit (card resize, number pop-in, icon swap,
avatar hover, tooltip, text reveal, accordion, toast, thinking state,
streaming text, text morph, assistant input). Adapt only where the design
system disagrees — the checkbox reveals the real `Check` glyph with a
clip-path instead of the snippet's own tick.

**Each snippet owns `transition` (and often `display`) on its element.** Two
snippets on one element overwrite each other and one silently stops
animating. Give each its own wrapper (`sugg-slot`, `asst-layer`), and restore
`display` with a two-class selector where a snippet sets it.
