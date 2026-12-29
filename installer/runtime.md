# What Lens runs and stores

Choose **Traces** to inspect recordings without starting eve. Inventory, trace inspection and [search](search.md) use eve’s discovery and reading helpers. They skip importing authored agent modules and compiling artifacts.

## Before opening chat

**Use a trusted project.** Live capabilities, attachment checks and session requests can start eve. Even opening **+** can request capabilities before the first message. Authored code runs with your local privileges.

| Action | What can change |
| --- | --- |
| Start eve | eve owns compilation, workers, workflows, source watching and shutdown. It may create build caches. |
| Enable a sandbox shell | With automatic installation enabled, eve 1.21.0 can add a missing `just-bash` to `devDependencies` and update the lockfile at startup. |
| [Connect a model](README.md#connect-a-model) | eve can save a project connection, update the selected agent’s model and change the machine default. |
| Run an agent | eve writes generated state and traces under the project’s `.eve/`. Lens clears `EVE_DEV_STATE_DIR` for hosts it starts. |

Lens imports installed eve helpers and leaves agent channels and eve library code intact. The default state path may be a symlink. Lens follows linked spool directories even outside the project, validates trace IDs and skips linked segment entries.

## Which server stops with Lens?

| Runtime ownership | Configuration | When you stop Lens |
| --- | --- | --- |
| `started` | Lens launches eve’s development server in a child process on localhost with a free port and default development extensions disabled. | The server stops. Other clients that attached to it disconnect too. |
| `attached` | The existing server keeps its host, port and extensions, including any enabled development extensions. | The server keeps running. |

Lens checks the selected application’s recorded localhost server before starting one. A stale record triggers startup. A temporary `.eve-lens-startup.lock` in the application directory lets one Lens process at a time start or attach.

**Restart Lens if the attached server changes.** Lens verifies the server ID before attaching, reporting readiness, checking uploads and sending client requests.

## Protect the launch link

Lens binds to `127.0.0.1`. Treat the printed link and token as credentials for local code execution.

1. The browser receives the initial token in the URL fragment. HTTP requests omit the fragment.
2. The app removes the fragment before rendering and exchanges the token for a temporary HttpOnly, SameSite=Strict cookie. It discards the bearer token without using localStorage or sessionStorage.
3. Refreshes and new tabs in the same browser use the cookie. It is named per port and scoped to the API path. Restarting Lens invalidates it. Use the new launch link to reconnect.

Lens rejects foreign origins and unexpected Host headers. Cookie access requires same-origin browser request metadata. Public HTML never issues credentials. Scripts can send `Authorization: Bearer <token>` to the [Lens API](../openapi.yaml).

## Control access to eve

The launch token protects Lens’s API. Direct requests to eve’s localhost listener follow the project’s eve channel rules, including any local development access. Disabled channels stay unavailable and stricter identity requirements still apply.

Lens uses eve’s TUI client options and linked-project helpers. A callback resolves credentials per request. Lens does not claim interactive terminal capabilities.

For custom outgoing credentials, keep the file private.

1. Save a JSON object of header names and string values, such as `{"Authorization":"Bearer …"}`.
2. Pass `--eve-headers /absolute/path/to/headers.json` at launch. An explicit Authorization header overrides automatic linked-project credentials.
3. Restart Lens after changing the file. Static headers load once at launch.

## Select an agent through the API

Discovery stays inside the selected directory. A standalone app or directly selected workspace member uses ID `root`. Selecting a workspace root lists members by eve name. Subagents appear in their root agent’s manifest and run through eve delegation.

| Task | Request |
| --- | --- |
| Create a session | Send `{"agentId":"support"}` for the support agent. You can omit `agentId` only for a single-agent catalog. |
| List sessions | Filter with `?agentId=support`. Results include `agentId` and cover sessions created through this launch. |
| Read traces | Use `/agents/:agentId/traces` to scope recordings to one agent. |

Each agent starts or attaches independently on demand. Inventory checks readiness with a one-second timeout and never starts a server. Each agent’s `runtime` reports a snapshot.

- `state` can be `disconnected`, `starting`, `ready` or `unavailable`.
- `ownership` can be `started`, `attached` or `null`.
- The eve server URL appears when available.
