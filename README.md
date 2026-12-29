# Lens

Run an eve agent in your browser or inspect a recorded run to see what the model said, which tools it called, and where an error occurred.

## Launch

From the root of a **trusted eve project**, run the beta with Node.js 24 or later. The project needs eve **1.21.0**, **1.25.0** or **1.28.0** installed.

```sh
npx h5-lens@next
```

Lens opens a local browser tab. **Keep the terminal link private.** Anyone with the link and access to the local server can run project code.

1. If the terminal asks for a model, choose a provider for chat or **Skip for now** to browse traces.
2. Open **Traces** to inspect a run, or choose **New chat** to send a message.
3. Press **Ctrl+C** in the terminal when you’re done.

No eve project yet? [Try the example agent](docs/development.md#try-a-live-agent) from a checkout of this repository.

## Workbench

| I want to… | Start here |
| --- | --- |
| See why a tool failed | In **Traces**, search for `tool.status:error`. Select a row to see the matching span. |
| Inspect a reply | Open **View trace** on the reply. Switch between **Tree** and **Timeline** without losing your selection. |
| Find a scheduled run or webhook | Click **Refresh**. External runs appear when eve records a trace in this project. For unrecorded runs, check eve’s logs. |
| Send a draft that needs login | Type `/login` in chat. Run the suggested [login command](installer/README.md#connect-a-model) in another terminal and retry. |

Recent chats cover this launch only. Recorded traces stay in the project’s `.eve/` directory.

## Execution and trust

Browsing traces does not start eve. Opening **+** in chat can start eve **before you send a message**. Project code runs with your local permissions. eve can install sandbox dependencies, change the lockfile or save model settings.

Lens adds no project dependency. npm may cache the package outside your project. Lens discards its search index on shutdown.

## Guides

- [Launch options, private builds and troubleshooting](installer/README.md)
- [Search examples and filters](installer/search.md)
- [Local access, project files and server shutdown](installer/runtime.md)
- [API routes and response formats](openapi.yaml)
- [Build from source, run tests and contribute](docs/development.md)

[Read the changelog](CHANGELOG.md) · [Send beta feedback](https://github.com/hsiez/eve-lens/issues/new?template=beta-feedback.yml)

Issues are public. Remove launch links, credentials and private trace data before posting.
