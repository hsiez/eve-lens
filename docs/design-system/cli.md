# eve-lens in the terminal

See the [launch guide](../../installer/README.md) for private setup, registry availability and recovery.

Use `eve-lens` for the product name throughout terminal output, including headings, prompts, errors and help. Use `Eve` for the agent framework.

Use the [product feedback rules](../../frontend/README.md#feedback-without-color) and the [color decisions](../../frontend/tokens/decisions/colors.json). The terminal owns the typeface, palette, line height and background. The [terminal renderer](../../src/terminal.js) translates those roles to the host’s ANSI styles. Command handlers supply content, outcomes and actions.

## CLI state machine

Help and version exit before project checks. Missing Eve stops launch or login and links to setup instructions. Lens never installs itself into the project.

```text
eve-lens → Read project and Eve
  ├─ Supported → Offer setup for known missing credentials → Launch → Show URL
  └─ Unsupported → Check stable release index
       ├─ Match → Suggest npx eve-lens@VERSION with launch options → Stop
       └─ No match or index unavailable → Explain recovery → Stop

login [provider] → Check provider and terminal → Choose agent if needed
  └─ Eve login prompts → Cancel or show model and launch command
```

The setup prompt can be skipped to browse traces. Stop the server with Ctrl+C. A failed compatibility check or launch exits with code 1. Use the supplied archive for private builds.

## Reading order

Lead with the question the user needs answered now. The typed command already identifies the task. Keep the installed Eve version in the compatibility check and bring it back only when it explains a decision.

| Stage | Lead with | Supporting detail |
| --- | --- | --- |
| Checking | Which Eve version are we checking? | One transient line |
| Incompatible launch | How do I open this project? | Eve and Lens versions and one copyable command |
| Running | Did the server start? | Project, stop shortcut and the full browser URL on the last line |
| Failed | What stopped me? | Affected input and one remedy |

Report success only after checking the result. Keep commands on their own line without a prompt character or trailing punctuation. Preserve an explicit project target when working outside the current folder.

Use a two-column inset, two spaces between labels and values, and one blank line between groups. Align details and wrapped lines under the headline text when it has a status marker. An error without a separate heading stays at regular weight. Put a long value below its label. Preserve full commands, paths and links so the user can copy them. Review at 40 and 80 columns.

## Roles

| Product decision | Terminal treatment |
| --- | --- |
| Primary text | Default foreground. Bold one short outcome per stage. Keep versions, explanations, questions and remedies at regular weight. Use bold headings in help |
| Secondary text | Dim field keys and optional context. Keep values at full contrast |
| Action | Regular-weight purple command (256-color palette entry 141) with a muted `↳`. Fall back to theme magenta on basic terminals |
| Text link | Underline the destination |
| Success | Green `◼` for completed eve-lens work. Keep Eve’s native prompt markers inside the labeled Eve setup section. Continue the muted rail through receipt fields and end it at the launch URL |
| Warning | Yellow `!` and the limitation or risk |
| Error | Red cross, what failed and one remedy |

Keep versions, paths, consequences and choices at full contrast. Use words that work without color. Avoid decorative panels and fixed RGB colors. Name the incompatible versions and show the recovery command. If Eve is missing, exit with an error, show the selected project and link to the [Eve setup guide](https://eve.dev/docs/getting-started). Leave setup to the user. Distinguish a missing tested release from a failed lookup. For project errors, identify the file or folder, why it matters and one fix. Never echo header values.

## Motion

Keep progress on one line for the entire operation. Use the one-cell Orbit spinner at 100 ms per frame. At a phase change, fill the spinner cell with `⠿`, then add one full cell to its right every 20 ms until the brush spans five cells. Sweep across the label and shrink at the right edge. The full transition takes 300 ms. If a phase ends mid-sweep, cancel the brush and show the next phase immediately with Orbit. Resume Orbit on the left when that label is revealed. Stop immediately when the work ends. Clear progress before any prompt, receipt or diagnostic. Never extend real work for the animation.

Use an ellipsis only on static progress labels. Use static phases for narrow terminals or `NO_MOTION=1`. Keep Orbit, the brush and normal terminal input in monochrome mode (`NO_COLOR=1` or `--no-color`).

## Interaction and automation

- Use interactive prompts only with terminal input and error output. Never prompt in CI, JSON mode or `--non-interactive` mode.
- Send results to stdout. Send prompts, progress, recovery commands and errors to stderr. Plain output uses words in place of status glyphs. Help is a requested result and works offline.
- `eve-lens --json` and piped startup preserve the launch object. Treat the browser link and launch token as secrets. Redact both in recordings and shared examples.
- Test redirects, narrow widths, disabled styling, failure cleanup, explicit project paths and cancellation. Run `node --test test/terminal.test.js test/launch.test.js` and `npm run lint`.
