# Lens frontend

Base UI-backed controls and React product components for the v1 trace explorer, inspector, and secondary playground. Shared defaults use decision tokens and support light/dark themes. Shared components have no model calls or API integration; the connected page owns API access. Each component has a colocated implementation, Storybook stories, and behavior tests.

The Lens website consumes selected components and the shared stylesheet through the private `eve-lens-ui` package exports. Add an export in `package.json` before importing a component from `website/`. Marketing styles live in the website and use the shared decision tokens.

## Run

Run `npm run lint` at the repository root, or `npm run lint` here, for the shared JavaScript/design checks. Root development dependencies must be installed. The [lint policy and initial audit](../docs/design-system/linting.md) document effect reviews, cleanup requirements, comment removal and the remaining typography/cache boundaries. `npm run lint:audit` at the root prints the effect/resource/review inventory. `npm run test:all` now runs lint before both unit suites.

From the repository root:

```sh
npm --prefix frontend ci
npm run storybook
npm run test:ui
npm run build-storybook
```

Storybook runs on port 6006. Use the **Dark / Light** toolbar to switch themes, including portal content. Open **Workbench / WorkbenchLayout / Composed Explorer** for an interactive fixture-backed explorer and playground. Its data and local sessions are demonstrations, not backend sessions. Run the browser gate for rendered-story accessibility and integrated interaction checks:

```sh
cd frontend
npx playwright install chromium
npm run build-storybook
npm run test:browser
```

Chromium audits every story in both themes with color contrast enabled, including open overlay stories. Assistive-technology and usability testing still require manual review. `npm run test:all` at the root runs both the backend and frontend suites. Set `EVE_LENS_TEST_NODE_MODULES` at the root to enable real-Eve backend tests.

Run `npm run dev:ui` from the repository root to review fixture data at http://127.0.0.1:5173/staging.html. See the [live setup](../README.md#launch) for a real project.

## Component contracts

Browse [components](src/components) for implementations, interactive examples and behavior tests. Start with the [workflow](AGENTS.md), [compound component example](../docs/design-system/component-exemplar.md) and [token guide](tokens/README.md). The private package shares primitives and presentation with the website. Keep data fetching and workspace decisions in [pages](src/pages). Base UI owns primitive interaction and accessibility. Preserve caller classes, inline overrides and render props.

## Trace investigation

[TraceExplorer](src/pages/HomePage/TraceExplorer.jsx) powers staging, the connected app and the marketing demo. Staging filters supplied traces locally. Connected dashboards keep the backend order and fetch full spans only on selection. Read [query semantics](../README.md#using-the-search-bar) before changing either path.

- [TraceTable](src/components/TraceTable) receives summaries. Pass the selected record to `selectedTrace`. `onSelectTrace` returns the record. Identity is the agent and trace ID pair. Each group of consecutive reloads shows only the newest marker, in either time order. The parent owns controlled widths. The final column fills the remaining space. Separators expose pixel limits and support keyboard resizing.
- `TraceViewer.SinglePane` accepts a trace with the operations the host wants to display. It preserves the selected row when returning from payload details. `TraceHeader compact` keeps the outcome and duration visible and puts the remaining metrics in a disclosure.
- [TraceViewer](src/components/TraceViewer) renders the drawer and full tab. Search opens a matching span. Opening a tab carries the selected span and activation forward. Tree and Timeline share the selection. The raw panel displays decoded attributes and copies the original record. Missing or empty traces have one message and recovery action.
- [WorkbenchTabs](src/components/WorkbenchTabs) keeps dashboard data while a tab is hidden. Closing a drawer restores focus to the operation when available. Keyboard deletion, reduced motion and interrupted pointer transitions must preserve focus and scroll.
- [ResizeHandle](src/components/ResizeHandle) previews geometry while dragging. Escape rolls back. Commit only the final width and preserve it when a narrow container temporarily stacks the panes.

## Feedback without color

A failed operation replaces its execution-path marker with a circled ×. The operation icon and title use the error foreground. Tree and timeline share the selected error surface and describe the failure to assistive technology. If the activation is the only span, the viewer shows its JSON in one pane and retains navigation.

Chat activity offers a disclosure only when a tool has input, output, or an error to inspect. Empty objects remain valid data. Each recorded value has an independent corner copy action. Cancellation stays visible as a neutral pill. Running labels remain available to assistive technology while the glow indicates progress visually.

Use `TraceEmptyState` for a workspace with no agents, an empty session history, no recorded traces or spans, and a missing trace. Supply the message as children and an optional `action` below it. A missing trace uses `urgent` with Dashboard in a tab or Refresh in a drawer. Keep loading, failed requests and filtered lists on their existing paths. The decorative grid responds to pointer speed outside the message, stops after one second and stays static under reduced motion. It adds no keyboard stops.


- When typing or clicking triggers an error, put one `Notice variant="inline"` immediately beside or below the field or action. Link it with `aria-describedby`, preserve existing help and keep the draft available. A short explanation or correction must work in grayscale. Keep suggestions clear of the message. Use polite feedback for typing and an alert for failed submissions. Mark a field invalid only when its value needs correcting.

- Reserve a row for feedback before validation and align the message with the typed text. Pass the `error` prop to a validating `TextField` from its first render, even when the value is empty. Omit it on fields without validation.
- Write one short problem and one fix. If the fix needs a long explanation, show one valid example instead, such as “Invalid duration. Try duration:>3s”. Leave punctuation off the end of a copyable example. A nearby Retry button can supply the next step. Omit internal names, repeated instructions and raw technical details.

Every alert must make sense in grayscale. Name the affected action or resource, say what changed and offer a useful next step when available. Keep one message and one recovery path per failure, close to the affected content.

- Pair colored text and icons with the matching borderless notice fill. Keep the invalid input outline and reserve the message padding even when the field is valid.
- **Blue · Information** explains a state or change. No action is required.
- **Amber · Warning** flags a limitation or risk while the user can continue.
- **Red · Error** identifies invalid input, failed actions and agent execution errors. Give a correction for invalid input. For agent execution failures, show **Failed**, **Errors recorded** or a circled cross with an accessible error description. An error in one span does not establish that the entire run failed.
- Use a banner when a condition affects a whole region. Place one shared `Notice` above the affected content and put any recovery button in its `action` slot. A valid search with missing trace content gets a warning above the results table. Leave the search field’s validation row available for query errors.
- Use a warning triangle with plain text when stale or partial results could mislead. Keep readable data available. Put a failed page request beside the pagination action.
- Underline text actions in messages and inherit the message color. In a side panel, show just the message and its actions without an icon or colored container. A valid search with no matches is neutral. Show metadata limitations alongside matching results.
- Use a blocked state in the smallest unusable region. A trace-wide failure replaces the viewer once. `TraceViewer` accepts `errorAction` for host navigation or falls back to `onRetry` for a retryable read. Use a neutral notice (`severity="neutral"`) for a trace that is no longer available. Offer Dashboard in a trace tab or Refresh in a panel to close the preview and reload the current results. Keep retryable read failures red.
- Explain unsuccessful actions beside the draft, request or control. Keep field corrections associated with their input. Reserve transient feedback for information that can safely be missed.
- Keep cancellations, refusals, reconnecting, unavailable metrics and empty results neutral. Never infer success or failure from missing data.
- `Notice` defaults to a polite status. Use the default for information. Choose `variant="warning"` for limited results, `"inline"` for a local error, `"issue"` for a section failure and `"blocked"` for replacement content. Use `urgent` for an immediate announcement independently of presentation. Avoid repeated announcements while editing.
- Review both themes at narrow and wide widths with saturation removed. Check that each failure is identifiable before hover or expansion and that keyboard users can reach recovery actions.

## When to use tooltips

Use the same rule in the workbench, marketing site and interactive demos. Before adding a hint, ask what someone learns by hovering or focusing.

- **Name an icon-only action.** Keep control tooltips to **one or two words** in sentence case. Prefer an action and its target, such as “Copy span”, “Close panel” or “Close row”. Use “Open row” when the state changes. `IconButton` uses its accessible `label` by default. For longer or dynamic labels, supply a short `tooltip` explicitly, such as “Close tab” for “Close deployment investigation”. Keep the full accessible name. Never truncate a sentence to meet the limit. Use `tooltip={false}` when another control already owns the hint. Use `tooltipDisabled` to temporarily pause a hint without remounting the focused button.
- **Reveal information the display omits.** The two-word limit applies to control labels. Informational hints should keep the details needed to understand the value. A compact date can show local and UTC timestamps. An abbreviated identifier can reveal its full text. A partial total marked `+` can explain how many steps reported usage. An unfamiliar gesture can have a short instruction.
- **Leave self-explanatory content alone.** A visible action label, a column name plus its full value, zero and a missing-value dash need no repeated hint or extra tab stop. Keep `3,129` and `$0.000078` plain when those are the recorded values. If a design shortens `3,129` to `3k`, reveal `3,129`. Show the full recorded dollar amount directly in the trace table and header. Costs never open a tooltip.

Use the shared Base UI-backed `Tooltip` or the control’s `tooltip` prop. Avoid HTML `title` and duplicate popups. Preserve independent accessible names and keep essential information visible or in an accessible disclosure. Check hover, keyboard focus and Escape, plus a case where no hint should appear. See **Workbench / TraceTable / Recorded Metrics**.

## Data boundary

The search backend returns **summary view models** for the table; trace detail endpoints return spans and nanosecond strings. The adapter reuses Eve summaries and adds ownership, recorded steps and usage coverage while indexing. `TraceTable` consumes `traceId`, optional `label`, `startedAt`, `durationMs`, `agentId`, `primaryAgentName`, `primarySessionId`, `inputTokens`, `outputTokens`, optional `costUsd`, `stepCount`, `usageCoverage`, and `errorSpanCount`. Older summary callers may omit metrics; the table displays them as unavailable. `TraceSummary` additionally consumes `agentNames`, `spanCount`, `modelCalls`, `toolCalls` and explicitly supplied `complete`. Local spans appearing on disk do not prove the whole trace completed.

Span components accept Eve-shaped `spanId`, `parentSpanId`, `name`, `startTimeNs`, `endTimeNs`, `attributes`, `statusCode`, `statusMessage`; nanosecond subtraction uses bigint before converting relative durations to milliseconds. Do not convert epoch nanoseconds to Number first.

The generic `Conversation` accepts `{id,role,content,executionAction?}` presentation data; optional `renderMessage(message)` supplies a custom body while preserving stable-ID deduplication and follow behavior. `headingLevel` defaults to 3; the playground uses 2 for message author headings. `appearance="chat"` places user messages in right-aligned neutral bubbles and agent replies on the left, with author headings visually hidden but accessible. Its log has no surrounding panel border, and the reading column, chat header and composer share the `size.panel.reading` maximum width (40rem). The connected playground passes native `EveMessage` objects and renders their `parts` through `Playground`. Eve owns event reduction, optimistic submissions, replay/deduplication and lifecycle state. Execution links still require verified trace mappings. Traces can contain multiple sessions; session filtering must not silently strip the trace's other spans.

`test/fixtures.js` and `test/WorkbenchFixture.jsx` are demonstrative fixtures only. No business logic or network clients are hidden in generic components.

## Chat

[ConnectedPlayground](src/pages/HomePage/ConnectedPlayground.jsx) binds the installed Eve client to [Playground](src/components/Playground). Validate with the live fixture before changing delivery, session or transport behavior. Keep retry feedback above the composer. Restore the original files on failed sends and protect any newer draft.

## Local attachment contract

With `commands` enabled, use the plus button for files, tools, connections and management. Type `/` in an empty message for management, or type `$` for static skills and `@` for connectors at the start of a word. Escape preserves typed shortcut text in the draft and dismisses a bare shortcut. On first use, type a skill name or choose Show skills to load the inventory. Typing a price such as `$20` skips lookup. Inventory lookup may start Eve without creating a session. Configured connectors may still require sign-in.

In the command-enabled composer, a leading dash and space display as a bullet. Copy and send retain the Markdown dash. Enter continues numbered items, including an empty first marker, and sends otherwise. Shift+Enter continues bullets, numbered items and tasks. Continuing an empty follow-up item exits the list. Backspace at the start of the item text removes its marker. Tab nests an item and Shift+Tab outdents it. When no further indentation change is possible, Tab moves focus normally. Code blocks retain plain newlines. List-only drafts use the first marker’s width for hanging indentation.

The command-enabled field uses a native editable surface with non-editable inline references. The browser handles text entry and composition. The editor stores selections as offsets in the serialized draft and keeps up to 100 undo groups. Replacing a draft externally resets its history. Clipboard input uses plain text only. Copy, delivery and retry use inline text such as `[[skill:review]]`, `[[tool:read_file]]` and `[[connection:Linear]]`. This syntax is reserved in user prose and renders on replay without fetching the inventory. Eve decides whether to use the requested capability and handles approvals. Files remain separate attachment parts. See **Playground / Inline Entities** for a local example.

`MessageComposer allowAttachments` exposes a native multiple-file picker, selected-file chips and removal controls. Selection stores only browser `File` objects; it reads no bytes and creates no object URLs. File-only sends are allowed. Text-only sends preserve `onSend(text)`; an attached send calls `onSend(parts)` with native Eve text/file parts, file name, MIME type and `ArrayBuffer` data. Eve’s client owns wire encoding. The playground passes that content directly to its existing `useEveAgent.send` callback.

In an active chat the transcript reaches the composer. Feedback overlays the bottom of the transcript without moving the composer or reserving a row.

Eve owns the allowed file sizes/types and message-part limits. The connected host provides `onValidateAttachments(metadata, {signal})`: it checks file names, browser-reported sizes/types and the text-part count before reading any bytes. The authenticated metadata route inspects the winning compiled Eve session channel in the runtime helper process, using Eve’s native module loader, framework registry, policy merging, media matching, error formatting and message-part constant. It does not start a session or invoke a model. An unavailable or unsupported channel configuration fails closed. Eve still validates actual bytes on submission, including source changes after preflight; there is no copied default limit or additional agent tool/extension. Preflight may start/attach the runtime and evaluate the selected authored channel module. Supported Eve internals remain version-pinned and integration-tested. Generic fixtures may omit the callback. After validation, files are read one at a time into native Eve parts. The native per-file and part-count bounds still permit large batches; buffers are retained until Eve accepts or rejects the send, rather than claiming a streaming browser upload. The composer aborts preflight on unmount and checks that lifetime after each file read so abandoned preparation cannot send a message. Request rejection displays the supplied error and preserves files/text for removal or retry. Local file-read failures remain in the composer without calling Eve. Successful sends remove only submitted files and retain text edited during submission. Pending attachment preparation/sending disables picker/removal and duplicate submission. Pending attachment cards use a 192px-equivalent preferred width and truncate long filenames in one horizontally scrolling row above the message field. When the row overflows, the file cards themselves compress into narrow spines at the edges as the row scrolls. As the shelf scrolls, an edge card entering the 80px-equivalent snap range can start settling into its spine in the current scroll direction. Each gesture can snap once, and further input interrupts the settle. Card contents remain visible until the 64px-equivalent collapse threshold. Reduced motion uses an immediate settle. Keyboard focus expands a compressed card to reveal its remove button. Scrolling dismisses filename tooltips until the pointer moves again. Remove returns focus to the paperclip, and the native input resets so the same file can be selected again. Remount with the session key for draft isolation; attachment support applies only in chat.

Sent user messages render previews for raster images, the first PDF page, UTF-8 documents and source files, DOCX paragraphs, ZIP file names, browser-supported audio and video, and explicitly fenced code. Download file saves the original when bytes are available, including for unsupported formats. Attachment cards appear above the user’s text in selection order, including during submission. Rendering preserves original part indexes for previews. Compact cards show a filename and file-type icon. Images with available bytes use a larger square thumbnail with an accessible name. The inspector shows the filename beside compact Download file and Close drawer controls in the body. Images without a preview use the standard file card. Opening a card moves focus to the attachment inspector, which appears beside the chat at wide widths and below it at narrow widths. The conversation header spans both panes and stays in place when the inspector opens. Escape or the Close control returns focus to the card. File metadata and previews are shown in the inspector. User messages render GitHub-flavored Markdown with safe links, literal HTML source and inline references outside code. The editor preserves the original Markdown for delivery, selection, copy and retry. CSS custom highlights mark links, code, headings, emphasis and strikethrough without introducing editable markup. Drafts over 16,384 characters and browsers without custom highlights retain plain editing. Sent Markdown still renders. PDF and DOCX rendering load on demand in the browser. The connected chat matches local file bytes by the native delivery receipt (or the unique delivery for a completed turn when Eve retains a temporary message ID) and keeps up to 8 MiB per file and 24 MiB total in the mounted conversation. Older previews fall back to a filename when the budget is reached. Eve 1.21.0 replays local upload metadata without the file bytes, so a fresh tab or application reload shows filenames. Opening a replayed attachment requests its bytes from the local workbench by agent, session, delivery and part index. The launch keeps up to 24 MiB of attachment data in memory, with an 8 MiB per-file limit. The inspector never fetches a URL supplied by a message. The **Sent attachment previews** story provides synthetic files for the rendering paths.

**Attachments** and **Attachment Rejection** stories use explicit local fixtures. Browser checks exercise selection, removal, file-only sending, rejection, long filenames, both themes and narrow widths. `npm run test:playground` also sends a 128 KiB local file through the real Eve hook/proxy, verifies a 512 KiB file is rejected before reading its bytes by a fixture Eve channel configured for 256 KiB, checks the authored media-type and native message-part limits, and retries after removal. This fixture uses Eve’s native just-bash sandbox; `EVE_LENS_TEST_NODE_MODULES` must point to an Eve installation with its `just-bash` peer installed. No agent provider call is made by the deterministic model.

The proxy streams the request into Eve’s authenticated client fetch with native Node streaming request support. It preserves content type, session ownership checks, cancellation, framing and Eve failure responses. Eve validates malformed JSON and its own protocol fields. Only the Lens-owned JSON endpoints use Lens’s 64 KiB parser; the native bridge does not materialize or reserialize the complete payload.

Streaming presentation caches follow React’s immutable input contract. Tool rows compare their native fields, Markdown skips unchanged text, and PayloadViewer retains only its current value’s formatted display/copy text. Replacing a value invalidates that local cache; no global payload cache or lifecycle effect is introduced. Collapsed disclosures keep their existing mounted-state contract. Regression tests verify that a new text delta does not serialize unchanged hidden historical output, while real output changes remain visible.

Disclosure layout is anchored to the trigger: panels occupy space below it. `Activity.Trigger` and `Disclosure.Trigger` expose the shared `data-disclosure-trigger` marker without changing Base UI interaction. Conversation owns scroll coordination: explicit disclosure activation pauses automatic following and retains the trigger’s viewport offset as content changes. If collapsing near the bottom would clamp the scroll range, measured end padding preserves that reading position. Manual wheel, touch, scroll or scroll-key input releases it; returning to the actual bottom resumes following. The scroll gutter stays stable so scrollbar appearance cannot shift the trigger sideways. This coordination uses the existing DOM-observation lifetime, with no new effect or timer. **Workbench / Conversation / Disclosure Reading** and **Expanded Disclosure Reading** cover downward expansion, collapse, nesting and incoming content.
