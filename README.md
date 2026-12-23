# Eve Lens

Local browser workbench and backend adapter for a project's installed Eve. Requires Node.js 24 or later and either Eve 1.21.0 or 1.25.0 in the selected project's dependency tree.

See the [changelog](CHANGELOG.md) for recent changes.

## Launch

From a trusted Eve project, run the private build directly from its archive. Replace the path with the one you received.

```sh
npx --package=/absolute/path/to/eve-lens-VERSION.tgz eve-lens
```

npm can cache the package outside your project. Press Ctrl+C to stop. Lens adds no project dependency and keeps its search index only for this launch. [Eve runtime and login](#execution-and-trust) can still write project files.

For development from this checkout, build once and launch with

```sh
npm ci
npm --prefix frontend ci
npm run build:ui
npm start -- --project /absolute/path/to/eve-project
```

**First chat** — At startup, the interactive CLI offers model setup when Eve reports missing credentials. Choose a provider or **Skip for now** to browse traces. To switch providers later, use [a terminal login command](installer/README.md#connect-a-model). In chat, `/login` shows a copyable terminal command. Lens checks Eve’s model status before the first send in a new chat. A disconnected Gateway or signed-out ChatGPT model keeps the message in the composer. Other models and unknown status follow Eve’s normal send path. Trace browsing works without model login.

Once published, run `npx eve-lens@next` for the beta or `npx eve-lens` for stable. Use `--project /absolute/path/to/eve-project` to select a folder. The project defaults to the current directory. `--port 0` selects a free port. An interactive terminal shows the workbench link and a stop shortcut. Set `NO_COLOR=1` for monochrome output or `NO_MOTION=1` for static progress. Combine both for plain, static output. Redirected output and `--json` print one JSON line containing `url`, `browserUrl`, `token`, `project`, and `eveVersion`. The CLI opens `browserUrl` automatically. `--no-open` disables browser launch for headless use and automation. The installed package includes the built frontend. Programmatic API requests use `Authorization: Bearer <token>`; the browser authenticates automatically through its session cookie.

Eve Lens binds to 127.0.0.1. The launch link carries the initial credential in a URL fragment, which is never sent over HTTP and is removed before rendering. The app automatically exchanges it for a temporary HttpOnly, SameSite=Strict cookie, then discards the bearer credential. Refreshing or opening another tab in the same browser stays connected without entering a token. The cookie is scoped to the API path, named per bound port, and invalidated on every Eve Lens restart; a new CLI launch opens the new connection automatically.

Requests from foreign origins and unexpected Host headers are rejected. Browser cookies are accepted only with same-origin browser request metadata; public HTML never issues a credential. Programmatic bearer authentication remains available. Treat the printed launch token and browser link as local execution credentials. No token-entry form, account setup, password storage, localStorage, or sessionStorage is required.

For private builds and version selection, follow the [launch guide](installer/README.md). See [terminal states](docs/design-system/cli.md) for command feedback.

## Try a live agent

The [live example](examples/live-agent) runs a real Eve agent with the local ChatGPT provider. Use Node.js 24 or later and a signed-in Codex CLI on your PATH. Check with `codex login status` and run `codex login` if needed. Messages and tool results go to the model and count toward your ChatGPT subscription usage.

Install once from the repository root. Skip the first two commands if you already installed the workbench dependencies.

```sh
npm ci
npm --prefix frontend ci
npm --prefix examples/live-agent ci
```

Run `npm run dev:live` to build the UI and open the workbench on this project. Choose **New Chat** and ask “Use get_time to show the current time in UTC and Tokyo.” Open **View trace** on the reply to inspect the model calls and the clock result. The agent disables optional default tools and provides a read-only UTC clock.

Use this private npm project for manual launch testing, too. It pins Eve independently of the workbench. Eve records sessions and traces under the example’s ignored `.eve/` directory. The automated tests still use the deterministic fixture and need no provider sign-in.

## Workbench

Choose **New chat** to run an agent or **Traces** to inspect recorded activity. Each dashboard keeps its query, column sizes and scroll position. Select a row to open the drawer, then expand it into a trace tab for a larger Tree or Timeline. Both views share span selection and raw JSON.

Use **Refresh** to see new local traces from schedules, webhooks or other clients. Lens can show an external run when Eve records a trace in the selected project. For work without a trace, check Eve’s logs. Recent chats only include sessions created during this Lens launch.

## Using the search bar

The live browser opens from the `browserUrl` printed by Eve Lens. A separate simulated preview runs at http://127.0.0.1:5173/staging.html after `npm run dev:ui`. Click **Search traces...** for examples and field suggestions. Type to preview matching rows, use Up/Down and Enter to choose a suggestion, and Escape to dismiss the menu. Enter also remembers a valid query in the active trace tab’s recent searches. Each tab keeps its own recent queries until that tab closes or the app reloads. The popup places recent queries above suggestions. While you edit a new query, it shows recent entries that match your text. Field filters appear as tokens inside the search bar when it loses focus. Hover or focus a token to reveal its remove button. Click the query to edit it as text, or use **Clear search** to clear the whole query.

Use ordinary text when you do not need a field filter. Add `field:value` tags to narrow the question. Tags and plain text can be combined in one query:

| Query                                    | What it finds                                                                           |
| ---------------------------------------- | --------------------------------------------------------------------------------------- |
| `deployment`                             | Literal text in trace labels, IDs, agent metadata or recorded content                   |
| `"deployment failure"`                   | That exact phrase, including the space                                                  |
| `tool:read_logs`                         | A trace containing the named tool                                                       |
| `tool:read_logs ECONNRESET`              | The named tool plus matching text; tool results/errors must come from the matching call |
| `tool:read_logs tool.status:error`       | A `read_logs` operation with a recorded error                                           |
| `tool:read_logs has:error`               | A trace that used `read_logs` and has an error anywhere, possibly in a different tool   |
| `output:"ECONNRESET"`                    | Text in an original tool result                                                         |
| `input:"deploy preview"`                 | Text in the original incoming message                                                   |
| `context:"deploy preview"`               | Text in model prompts, including copied conversation history                            |
| `reply:"retry later"`                    | Text in recorded model output                                                           |
| `error:"Permission denied"`              | Recorded status messages or exception messages/stacks                                   |
| `agent:research duration:>3s`            | Matching agent membership and more than three seconds of elapsed trace time             |
| `session:session-id`                     | An exact recorded session ID; a session can contain several traces                      |
| `trace:0123456789abcdef0123456789abcdef` | An exact trace ID                                                                       |

Agent names and tool/session/trace identifiers use exact, case-insensitive matching. `agent:` can match the workspace source ID or an agent name recorded inside a trace. An agent-scoped trace URL still constrains the workspace source. Duration accepts `>`, `>=`, `<`, `<=` and `=` with `ms` or `s`, for example `duration:>=500ms`. Duration is elapsed trace time, not the sum of parallel tools’ durations.

Every term must match (**AND**). Plain words are separate terms: `deployment failure` can find the words in different recorded fields, while `"deployment failure"` requires the phrase in one field. Text matching is a case-insensitive literal substring search: `CONNRESET` can match `ECONNRESET`, and punctuation is literal. It does not interpret regular expressions, SQL, FTS syntax, OR operators or natural-language questions. Quote a phrase containing spaces or a literal colon, such as `"https://example.com"`; escape a quote inside a phrase as `\"`.

Bare text searches original incoming input, tool arguments/results, replies and errors, plus the trace’s label, ID and agent metadata. It excludes model prompt history unless you explicitly use `context:`. This prevents a tool result copied into later conversation context from silently becoming another original-output match. Serialized JSON payloads are decoded once and searched as their content values, not their property names; a phrase does not cross separate JSON values or messages. String values remain literal, including `null`, scientific notation, quoted text, and long numeric identifiers. When tool tags are present, tool status and tool-scoped payload terms must match one canonical operation, including when the same tool ran several times.

Incomplete quotes, missing values, unknown fields and invalid durations show a validation message. The current query limit is 2000 characters and 32 terms. Only `error` is supported by `has:` and `tool.status:`. Missing timing cannot satisfy a numeric duration filter. A recorded tool error does not imply that the agent ultimately failed, and an ended span does not establish completion of the whole trace.

Selecting a result opens the first matching span when the record identifies one. Tool filters apply to the same canonical operation. A wrapper may supply the error while its child execution supplies the tool name. Use `has:error` for errors anywhere in the trace.

Typing keeps earlier rows visible and unavailable for selection until the new results arrive. Refresh keeps the inspector open. A changed search index invalidates pagination and restarts at page one.

## Data and API

See [OpenAPI](openapi.yaml) for routes, authentication and response formats. Search returns summaries and plain-text match evidence. Load details by agent and trace ID. A cursor belongs to one query, source scope, sort and index revision. Restart without the cursor on HTTP 409.

### How the backend searches

Eve’s OTLP segment files remain the source of truth. The first search of each launch builds a temporary SQLite index in a worker using the installed Eve reader, summary and operation helpers. SQLite manages temporary storage and discards the index when the database closes. Search leaves no index in the project and does not start Eve, import authored agent modules or rewrite source traces. Failed initialization is retried on the next search.

The projection contains summaries, metadata memberships, canonical tool-operation metadata and captured content values with their source locations. It does not store another complete span tree. Structured filters use normal database indexes. SQLite’s trigram text index narrows candidates for strings of at least three Unicode code points; a final literal substring check determines the match. Short strings use the same literal check without trigram acceleration. The search bar never passes user input directly to SQL or FTS operators. Parsing and database work run in the worker so the HTTP server can continue serving other requests.

Before each search, the worker reconciles the workspace spool. It compares segment filenames and file signatures, parses changed traces in bounded work, and transactionally replaces their projections. Unchanged traces reuse the persisted projection; changes to the extraction version automatically rebuild older projections on the next search. New spans can change operation pairing and totals, so the whole affected trace is recomputed through Eve’s helpers. Checkpoints are saved only with a successful transaction. Changed malformed segments cannot leave their old payloads searchable; valid portions remain available with incomplete coverage and unreadable segments are retried on later searches.

Source pruning and removed segments are reflected on the next search. A source that cannot be listed is excluded from that response and reported through coverage. This is request-driven reconciliation, not a background watcher or an archive beyond Eve retention. Each trace has an indexing limit of 64 MiB of source segments, 10,000 segments and 40 content nesting levels; traces beyond these limits are omitted with an issue instead of silently returning complete coverage. Eve’s reader also skips individual segment files larger than 8 MiB. Source discovery still scans filesystem metadata on each search, even when payload parsing is skipped.

The first search after restarting may take longer on large histories. Cursors expire with the index. Restart pagination without a cursor after HTTP 409. Earlier builds may have left `.eve-lens/search-v1.sqlite` and its `-wal` and `-shm` files. Once all old instances are stopped, those derived files can be removed. Keep Eve’s original `.eve/` recordings.

## Execution and trust

Inventory uses Eve's non-importing discovery API. Reading inventory, recorded traces or search results does not start the execution host, import authored agent modules, or compile artifacts. The first request for live capabilities, attachment preflight or a chat session can start Eve through its development-server launcher in a child process. Opening **+** in chat can request capabilities before you send a message. Eve owns compilation, workers, workflows, source watching, and shutdown. Eve Lens requests localhost binding and a free port. Eve Lens reads the selected application's Eve server record and checks the recorded localhost server. Eve Lens checks the server ID before attaching, reporting readiness, checking uploads or sending a client request. If the server changes after attachment, restart Eve Lens to reconnect. Startup is serialized between Eve Lens processes by a temporary `.eve-lens-startup.lock` in the application directory. A stale server record falls back to startup.

**Attached servers retain their active configuration.** Eve Lens's host, port, and default-extension startup choices apply only to servers it starts. Attached servers can have different settings, including enabled development extensions. Closing Eve Lens leaves an attached server running. Closing Eve Lens stops a server it started, which also disconnects any other clients that subsequently attached to that server. Default development extensions are disabled for servers started by Eve Lens.

Eve Lens uses the same local client-options and linked-project credential helpers as Eve's TUI. Credentials are resolved through a callback for each request. Eve Lens does not claim interactive-terminal capabilities. The existing Eve channel decides access, including any stricter identity requirements. A disabled Eve channel remains unavailable.

For custom credentials, pass `--eve-headers /absolute/path/to/headers.json`. The file contains a JSON object of header names and string values, for example `{"Authorization":"Bearer …"}`. An explicit Authorization header takes precedence over automatic linked-project credentials. The file is read at launch; restart Eve Lens after changing static credentials. Keep it private. Eve Lens's incoming launch token is separate from these outgoing credentials.

Eve Lens's token protects its own API. Direct access to Eve's localhost listener follows the project's Eve channel authorization, including local-development access where configured. Eve Lens admits only session IDs created through its own launch. Recorded traces are read from the selected project's spool. Linked spool directories are followed, including destinations outside the project, consistent with Eve's filesystem behavior. Trace IDs remain validated; linked segment entries are skipped.

Authored code executes with the user's local privileges, as it does under Eve. Eve owns generated state and trace recording under the project's `.eve` directory. Eve Lens clears `EVE_DEV_STATE_DIR` for its launched host to use that project's default state path (which may be a symlink). Eve may create build caches. Eve Lens imports installed Eve helpers without rewriting agent channels or Eve library code.

**Starting Eve can change project dependencies.** Eve Lens respects the project's sandbox settings. Eve 1.21.0 can install `just-bash` to give the agent a shell, even before you send a message in the browser. If automatic installation is enabled and the package is missing, Eve can add it to `devDependencies` and update the lockfile. Browsing recorded traces alone does not trigger this installation.

Select an Eve application, workspace root, or workspace member. A standalone application or selected member has API ID `root`. A selected workspace lists its members by Eve's member names. Subagents appear inside their root agent's discovery manifest and execute through Eve's delegation behavior. Discovery stays within the selected directory; unrelated projects are excluded.

For a workspace, supply `{"agentId":"support"}` when creating a session. Omitting agentId selects the only agent when the catalog contains exactly one. Session listings include agentId. Trace routes are nested under `/agents/:agentId/traces`. Session lists support `?agentId=support` filtering. Each inventory agent includes `runtime` with `state` (`disconnected`, `starting`, `ready`, or `unavailable`), `ownership` (`started`, `attached`, or null), and the Eve server URL when available. Runtime readiness is checked when inventory is requested, with a one-second timeout; it is a point-in-time observation. Inspecting inventory does not start a server. Each agent starts or attaches independently on its first session request. The adapter is version-gated because the discovery and hosting APIs are internal. Other Eve versions fail with an explicit compatibility error.

## Verification

`npm run lint` checks JavaScript correctness, design-decision usage, code comments, effect dependencies and reviewed resource lifetimes. `npm run lint:audit` inventories effects, resources and patterns that need human review. See the [lint policy and initial repairs](docs/design-system/linting.md) for supported checks, intentional boundaries and outstanding cache-lifetime work. Root development dependencies provide the lint tools; `npm run test:all` runs lint before the backend and frontend unit suites.

The [Quality GitHub Actions workflow](.github/workflows/quality.yml) runs on pushes and pull requests. Its **Lint** job checks JavaScript/React, design-system usage, the effect inventory and linter regression tests. **Tests and build** follows a successful lint run with backend/frontend tests, token freshness, formatting and a Storybook build.

```sh
npm test
EVE_LENS_TEST_NODE_MODULES=/absolute/path/to/project/node_modules npm test
EVE_LENS_TEST_NODE_MODULES=/absolute/path/to/project/node_modules npm run test:playground
```

### Eve release compatibility

Eve Lens resolves Eve from the selected project. The production allowlist lives in `src/eve-versions.json`; keep it exact because the adapter loads Eve internals. The compatibility job installs the baseline fixture from its committed lockfile, then runs discovery, chat/replay, and trace checks against real Eve. It treats skipped checks as a failure.

Run `npm run test:eve-compatibility` for every supported version, `npm run test:eve-compatibility -- 1.21.0` for an exact candidate, or `npm run test:eve-compatibility -- --discover` for current npm candidates. Discovery checks the latest stable and most recently published prerelease and records each result in the workflow summary. Candidate results are advisory in discovery runs. Discovery runs on a schedule and when a PR changes the compatibility harness. Manual runs for a specific version and the baseline CI check fail on a failed probe. Production support is unchanged by a candidate probe, which uses an isolated copy of the adapter.

Dependabot opens fixture bump PRs where npm can track the release channel. To promote a passing version, update the fixture manifest and lockfile and add the exact version to the production allowlist in one PR. Retain earlier supported versions while their probes pass. For an incompatible version, keep the last passing support, adapt Eve Lens, and report Eve regressions or missing public APIs upstream. If a pinned temporary fork is needed, track its revision and removal condition in the upgrade issue.

The integration fixture supplies a deterministic model through Eve's model interface. The compatibility harness supplies a local response to Eve's compiler model-catalog lookup and restricts fetch traffic during the tests to loopback. Run `node scripts/verify-pack.js` to build one tarball and test it against every supported Eve version. The verifier runs the real-Eve checks against the packaged CLI outside the project to check app assets, authentication, and shutdown.

`test:playground` builds the app and drives the real Eve React hook against that deterministic fixture in Chromium. It verifies lazy session creation, streaming replies, independent tabs, retained drafts, closing without cancellation, and both-theme accessibility. Install Chromium once with `npm --prefix frontend exec -- playwright install chromium` if needed.

See the [frontend guide](frontend/README.md) for UI verification, [quality policy](docs/design-system/linting.md) for review criteria, [website guide](website/README.md) for the marketing demo and [release instructions](installer/README.md#prepare-a-release) for distribution.
