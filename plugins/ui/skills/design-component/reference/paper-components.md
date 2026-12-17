# Paper components: place them, never redraw them

The library's controls exist in Paper as components. Each is generated from
source beside the React component and checked against it in Chromium, so an
instance is the right size, colour and type. A drawing of the same control is
a guess, and nothing notices when it drifts.

`get_basic_info` lists a file's components. If the one you need is there, place
it. If it is not, the file was not started from one that holds them, or the
component is not published yet: read its numbers with `design:primitives` and
draw it, and say in the handoff that it is a drawing.

## Placing one

```jsx
import Button from 'paper:components/<component id>';
<Button size="md" variant="secondary">Save draft</Button>
```

- **Change what it shows with props** (`update_props`), then with its slots. A
  direct edit inside an instance is an override on that one instance.
- **Props are the code's**, with the same names and defaults. Two are Paper's
  own and never reach code: `state` (hover, pressed, focus) and `scheme`.
- **A value the component cannot show is a finding.** It is a missing prop or a
  design the library does not have. Report it; do not detach the instance or
  override your way to it.
- **Never edit a library component in Paper.** The next push replaces the edit.
  The change belongs in the library.

## Traps

| Trap | Rule |
| --- | --- |
| Dark instances that stay light | Paper has no token modes. Set `scheme="dark"` on each instance; a dark frame around it changes nothing |
| An icon that stays black on a dark or filled control | A slot passes no `currentColor`. Set the glyph's stroke or fill to the ink token of that variant and scheme |
| A border, outline or ring that is not there | A line whose **width** is a token disappears without an error. Write `1.5px`; the colour may be a token |
| Replacing a drawing: hiding the old one | `display: none` on a node erases its own flex styles, so it does not come back as it was. Move it into a frame and hide that frame |
| A component that looks right in code and wrong in Paper | Paper drops some styles without an error. Look at one instance in each scheme, at `scale: 2` |
| Copying an instance to another file | Untested. Start the file from one that already holds the components |
