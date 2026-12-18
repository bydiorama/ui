# Paper components: place them, never redraw them

The library's controls exist in Paper as components. Each is generated from
source beside the React component and checked against it in Chromium, so an
instance is the right size, colour and type. A drawing of the same control is
a guess, and nothing notices when it drifts.

`get_basic_info` lists a file's components. If the one you need is there, place
it. If it is not, the file was not started from one that holds them, or the
component is not published yet: read its numbers with `design:primitives` and
draw it, and say in the handoff that it is a drawing.

## Starting a project file

Clone the starter, "[Starter] Diorama UI": every component, and every token they
read in light and dark, with nothing else. A clone keeps the components, their
IDs, the tokens and the code links, and owes the starter nothing after.

1. `create_file` with `cloneFileId` set to the starter, named for the project.
   In the dashboard, "Duplicate" does the same.
2. Set the brand: `ui_theme` turns a preset or a brand's colours, fonts and
   corners into tokens for `set_tokens`. It covers the 74 baseline tokens in
   light; control radius, hover and disabled colours and every `--ui-dark-*`
   token keep the default theme's values until it covers them too.
3. Design on the "Screens" page with instances. Props first, slots second; an
   override is a one-off.
4. Build what the library lacks as a component in the project file, from
   instances, on a page of its own.
5. When the project has a repo, point each component's code link at the copy
   installed there.

To bring a clone up to date with the library, push into it from the library
repo with a lock of the project's own: `node scripts/paper-push.mjs --file
<clone id> --lock <project lock> --from <starter id>`. `--from` is needed once:
it records the starter's component IDs, which the clone kept, so the push
updates those components instead of creating every one again. Later pushes
need only `--file` and `--lock`. Keep the project's lock in the project's repo,
never in the library's shared lock.

A file that already exists and was not cloned gets the components pushed into
it the same way, without `--from`: `--name "<file name>"` starts its lock
entry, and its component IDs are its own.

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
| Copying an instance to another file | Untested. Clone the starter, or push the components into the file |
