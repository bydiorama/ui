# Drawing a screen: the chrome has sheets too

Controls are instances (`paper-components.md`). `design:primitives` covers the
ones that are not published. Neither covers Header, Sidebar,
Nav Rail or the way they connect, and a screen is mostly those. Before
drawing an app frame, read **their component sheets** and **`Patterns ---
Navigation`**, which is the contract between them — the component sheets
specify the parts, the pattern sheet specifies what pressing something does.

Four screens shipped here built from a paraphrase of that chrome instead, and
every one of them was wrong in the same quiet way: a wordmark where the sheet
draws a 32px brand mark, a bare hamburger where `chromeControl` puts a
`bg-elevated` 32px square, nav items at `label-md`/500 where Header.Item is
`button-sm`/600 with the CURRENT item **receding** to `ink-muted`, a Sidebar
with gaps between rows where the real one stacks them flush and lets each
row's own 12px padding make the rhythm. Every value was a legal token. None
was the component. The reviewer's note was one line: *look at the sidebar or
navigational menu header.*

The pattern sheet also settles things a component sheet cannot: a control that
GOES somewhere is a link and one that OPENS something is a button; a layout
renders the rail **or** the bar's menu button, never both; exactly one item per
nav carries `aria-current`. Drawing two collapsed states, or a menu button with
no surface behind it, is a layout bug the components will not catch for you.
