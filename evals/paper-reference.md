# Paper reference files

Step 0.5 of [`docs/agent-context-plan.md`](../docs/agent-context-plan.md):
the trial's colour tokens, plus the structural tokens a model needs to draw UI
at the system's sizes.

| Arm | File | Tokens |
| --- | --- | --- |
| Step 0, colour only | [Diorama UI eval — Step 0 arm](https://app.paper.design/file/01M8RT9FSNSRBW77D23VWX1FYH) | 27 colour |
| Step 0.5 | [Diorama UI — Baseline tokens](https://app.paper.design/file/01M8RPF5AQSA7GV845T8T47KNX) | 27 colour + 44 structural |

The Step 0 arm is a copy, made 2026-12-01, of the trial file ("Diorama - 2026
- UI Public Page", token hash `6ca2f6a8`), with the same tokens and the
artboards as they were at the trial. The trial file is a design file for the
site and other derivatives, not part of the library, and it keeps being
edited, so the evals use the copy. The Step 0.5 file is the public baseline described
in [`design/paper/README.md`](../design/paper/README.md#two-public-token-files);
the library file holds the rest of the tokens and is not an eval arm.

## What the baseline holds

44 structural tokens, all `--ui-*` names from the theme, values resolved to px
from `registry/themes/theme-zero/theme-zero.css`.

| Group | Count | Tokens |
| --- | --- | --- |
| Font | 1 | `--ui-font-body` |
| Type sizes | 10 | `--ui-text-{display-lg,display-md,title-lg,title-md,title-sm,body-md,body-sm,label-md,caption,button-sm}` |
| Type weights | 10 | the same ten roles, `-weight` |
| Space scale | 8 | `--ui-space-xs` … `--ui-space-4xl` (4–64px) |
| Controls | 3 | `--ui-control-{sm,md,lg}-height` (24, 32, 44) |
| Fields | 3 | `--ui-field-{sm,md,lg}-height` (32, 40, 48) |
| Hit area | 1 | `--ui-hit-area-min` (24) |
| Strokes | 3 | `--ui-stroke-{default,hairline,thick}` (1, 1.5, 2) |
| Radius | 5 | `--ui-radius-{sm,md,lg,xl,full}` (4, 8, 16, 24, 999) |

Choices:

- Fluid display and title sizes use the clamp maximum (display-lg 48px,
  title-lg 24px).
- Strokes and heights use Paper's `spacing` type; Paper has no border-width
  type.
- Left out, and in the library file: leading and tracking (every role uses
  -0.02em), the stack and inset aliases, control and field insets,
  `--ui-hit-area-touch`, focus-ring width and offset, control radii,
  `--ui-radius-2xl`, and the type roles body-lg, label-sm, footnote,
  button-lg, figure, dense-md and dense-sm.
- Not in any Paper file: motion, shadows, z, dark values. Paper has no type
  for them.

The file first held 100 structural tokens (2026-12-01). It was cut to 44 the
same day, because the 100 broke the budget below.

## Read cost

Characters of `get_basic_info` output, rebuilt as two-space JSON (Paper's
format) from the values Paper returned, and measured with `.length`. These
are reconstructions, not tokenizer counts.

| Structural set | Change, chars | Plan's calibration (8 chars/token) | 4 chars/token |
| --- | --- | --- | --- |
| 100 tokens (first version) | +8,128 | about 1,010 | about 2,030 |
| 44 tokens (now) | +3,503 | about 440 | about 880 |

The colour tokens' block is 2,010 characters, which the plan puts at about 250
tokens; that is where its 8 characters per token comes from.

### Budget

On the plan's calibration the baseline adds about 690 tokens in total (250
colour + 440 structural). With the MCP tool definitions (about 170) that is
about 860. The cap was 600; it was raised to 1,000 on 2026-12-01 to keep the
baseline whole rather than drop the weights. At four characters per token the
baseline alone is about 1,380, so the calibration still matters: record the
LM Studio prompt count with the Step 0 arm and with the baseline on the first
Step 0.5 run, and revisit the cap if the measured increase is over it.

## Using it in the A/B

1. Record the prompt counts above.
2. For each run, duplicate the arm's file and paste the task prompt verbatim,
   as in [`README.md`](README.md). Do not edit the arm files themselves.
3. A size or radius is on-system if it matches a token in the file: control
   24/32/44, field 32/40/48, radius 4/8/16/24/999, stroke 1/1.5/2, the type
   roles.
4. The plan's keep rule, as written: "deviation counts for sizes and radii
   fall."

Not done here: the plan's second bullet, `--ui-text-on-accent` pairings and
roles the baseline shows being misused. It waits for the Step 0 results.

Confounds:

- The arms differ in more than tokens: the Step 0 arm holds 21 artboards of
  site drafts that a model can read and copy, and the baseline is empty. For
  a clean comparison, also run Step 0 on a duplicate of the baseline with the
  44 structural tokens deleted.
- `get_basic_info` shows name and value only. The size tokens
  `--ui-text-<role>` sit next to the colour tokens `--ui-text-primary`,
  `--ui-text-muted` and `--ui-text-on-accent`, so a model can read
  `--ui-text-caption: 12px` as a colour, or the reverse. Score a size token
  used as a colour, or a colour token used as a size, under `role`, and
  record whether the run called `get_tokens` or only `get_basic_info`.
