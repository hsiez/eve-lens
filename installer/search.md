# Search recorded traces

Open **Traces** and try `has:error` to find runs with a recorded error. A tool can fail even when the agent recovers and finishes the task.

1. Click **Search traces...** and type a query. Earlier rows stay visible but cannot be selected while results load.
2. Use ↑ or ↓ to highlight a suggestion and Enter to accept it. Escape closes the menu.
3. Select a row to inspect the first matching span when available. Expand the drawer into a tab to compare **Tree**, **Timeline** and raw JSON.

Each dashboard keeps its query, column widths and scroll position. **Refresh** keeps the inspector open. A changed index returns the list to page one.

## Choose a filter

### Find words or phrases

| Query | What matches |
| --- | --- |
| `deployment` | A label, ID, agent metadata, incoming message, tool argument or result, reply or error |
| `deployment failure` | Both words, even in different fields |
| `"deployment failure"` | The phrase in one field |
| `"https://example.com"` | A literal URL including the colon |

Every term must match. Text is literal and case-insensitive, so `CONNRESET` matches `ECONNRESET`. Quote spaces and literal colons. Use `\"` inside a quoted phrase. Search treats punctuation literally and supports no regex, SQL, FTS, OR or natural-language operators.

### Find the tool that failed

| Query | What matches |
| --- | --- |
| `tool:read_logs` | A call to the named tool |
| `tool:read_logs ECONNRESET` | The named tool plus matching text. Tool results or errors must come from the matching call. |
| `tool:read_logs tool.status:error` | The **read_logs call itself** recorded an error |
| `tool:read_logs has:error` | A trace with a read_logs call and an error **anywhere**, even in another tool |
| `error:"Permission denied"` | A status message, exception message or stack containing the phrase |

With a tool filter, tool status and tool-specific payload terms must match a single operation, even across repeated calls. A wrapper can supply the error while its child execution supplies the tool name.

### Identify who said it

| Query | Where Lens looks |
| --- | --- |
| `input:"deploy preview"` | Original incoming messages |
| `context:"deploy preview"` | Model prompts, including copied history |
| `output:"ECONNRESET"` | Original tool results |
| `reply:"retry later"` | Recorded model output |

Only `context:` searches prompt history. A tool result copied into a later prompt won’t count as another original result.

Lens decodes serialized JSON once and searches values, excluding property names. Phrases stay within one value or message. Strings such as `null`, scientific notation, quoted text and long numeric IDs retain their literal spelling.

### Narrow by agent, time or ID

| Query | What matches |
| --- | --- |
| `agent:research duration:>3s` | The research agent and more than three seconds of elapsed trace time |
| `duration:>=500ms` | At least half a second, including time spent waiting |
| `session:session-id` | An exact session ID, which can cover several traces |
| `trace:0123456789abcdef0123456789abcdef` | An exact trace ID |

Agent names and tool, session and trace identifiers require exact, case-insensitive matches. `agent:` matches a workspace source ID or a recorded agent name within the URL’s source scope.

Use `>`, `>=`, `<`, `<=` or `=` with `ms` or `s`. Duration measures elapsed time without adding overlapping tool durations. Missing timing cannot match. One ended span does not prove the trace finished.

## Edit or repeat a search

- **Reuse** a valid query by pressing Enter to save it. Matching recent searches appear above suggestions until you close the tab or reload the app.
- **Edit** a filter by clicking the query. When focus leaves the field, filters become tokens. Hover or focus a token to remove it.
- **Reset** with **Clear search**.
- **Fix a validation error** by checking quotes, field names, missing values and duration units. Only `error` works with `has:` and `tool.status:`. Stay within 2,000 characters and 32 terms.

## Data and API

Use the [OpenAPI reference](../openapi.yaml) for authentication and routes. Search returns summaries and plain-text match evidence. Fetch details by agent and trace ID.

**HTTP 409** means you should restart pagination without the cursor. A cursor belongs to one query, source scope, sort order and index revision. Restarting Lens expires it.

## How the backend searches

The first search after launch can take longer on large histories. Lens builds a temporary SQLite index in a worker using eve’s reader, summary and operation helpers. SQLite discards it when the database closes. A failed initialization retries on the next search.

### What gets indexed

eve’s OTLP segments remain the source of truth. The index stores summaries, metadata memberships, tool operations, captured values and source locations. Full span trees stay in the recordings.

The worker parses queries and runs database operations so the HTTP server stays responsive. Structured filters use database indexes. For text of at least three Unicode code points, a trigram index narrows candidates. All lengths get a final literal substring check. User input never runs directly as SQL or FTS operators.

### When results change

1. Each search scans filenames and signatures in the workspace spool. Lens follows eve’s retention and keeps no background watcher.
2. The worker parses changes in bounded batches. It recomputes each affected trace because new spans can change tool pairing and totals. An extraction version change also forces a rebuild.
3. A transaction replaces affected records and saves checkpoints together. Unchanged traces reuse their indexed data. Removed segments disappear from results.

### Why coverage can be incomplete

| Condition | Result |
| --- | --- |
| A source cannot be listed | Lens excludes it from that response and reports the gap. |
| A changed segment is malformed | Old content stops matching. Valid portions remain searchable. Later searches retry unreadable segments. |
| A segment exceeds 8 MiB | eve’s reader skips that file. |
| A trace exceeds 64 MiB of source segments, 10,000 segments or 40 content nesting levels | Lens omits the trace and reports an issue. |

**Old installs** may leave `.eve-lens/search-v1.sqlite` and its `-wal` and `-shm` files. You can remove those derived files once all old instances stop. Keep the original `.eve/` recordings.
