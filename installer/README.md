# Launch Eve Lens

Use Node.js 24 or later in a project with Eve 1.21.0 or 1.25.0 already installed. Create the Eve project first.

## Run without installing

From a trusted Eve project, use the supplied archive. Replace the example path with your file.

```sh
npx --package=/absolute/path/to/eve-lens-VERSION.tgz eve-lens
```

After publication, use `npx eve-lens@next` for the beta and `npx eve-lens` for stable. npm may prompt before downloading to its cache. To run another command with a private archive, append it to the archive invocation, for example `login`.

Keep the launch link private. Press Ctrl+C to stop. There is no Lens dependency to uninstall. The search index is temporary. Existing installs and old caches are left alone. Keep Eve’s `.eve/` recordings.

Opening **+** can start Eve and run project code. Eve may install sandbox dependencies or write model settings. Lens uses a temporary startup lock when starting or attaching to Eve. See [execution and trust](../README.md#execution-and-trust).

## Compatibility

Launch checks the installed Eve version against the running copy of Lens. A match skips the release lookup. On a mismatch, Lens checks the stable compatibility index and suggests an exact one-off command, such as `npx eve-lens@0.2.0`. It exits without replacing dependencies. Until a stable index is published, use a supplied archive tested against your Eve version.

## Connect a model

The examples below use stable. For a published beta use `npx eve-lens@next login`. For a private archive, append `login` to the original archive command.

Interactive launch checks whether Eve needs credentials for the configured model.

Choose a provider in the terminal or select **Skip for now** to browse traces. If you skip, Lens offers setup on the next start while credentials are missing. In a workspace, choose the agent if several need setup. The connection is shared at the project root. Eve can update the chosen agent’s model.

The check uses Eve’s credential resolution without sending a chat message. It skips custom or dynamic models it cannot identify, running Eve servers and launches with `--eve-headers`. It does not validate every key with the provider. JSON, CI, redirected input or output and `--non-interactive` never prompt. Use `npx eve-lens login` to reconnect or switch providers.

| Connection | Command |
| --- | --- |
| Vercel account | `npx eve-lens login vercel` |
| AI Gateway API key | `npx eve-lens login vercel-api-key` |
| ChatGPT subscription | `npx eve-lens login chatgpt` |
| OpenAI API key | `npx eve-lens login openai-api-key` |
| Anthropic API key | `npx eve-lens login anthropic-api-key` |

Eve runs its [local login flow](https://eve.dev/docs/guides/dev-tui). Enter keys only at Eve’s masked prompt. Eve can update the agent’s model, save the project connection and set the machine’s default connection. Login requires an interactive terminal.

In chat, `/login` shows the command to copy into another terminal. Retry your message after connecting. If the running server still reports a missing connection, save your draft and restart the Eve server and Lens. A restart ends the current Lens session.

## Launch options

Use `--project PATH` to choose an Eve project, `--no-open` to skip browser launch or `--non-interactive` to skip prompts, motion and browser launch. Run `npx eve-lens --help` for all options. Use `--json --no-open` for automation. Keep the launch token private.

## Recovery

| Problem | Next step |
| --- | --- |
| Eve is missing | Follow the [Eve setup guide](https://eve.dev/docs/getting-started) in your project. eve-lens leaves setup to you. |
| No tested release | Check the [latest release](https://github.com/hsiez/eve-lens/releases/latest) for supported Eve versions. Lens never selects a nearby version. |
| Index unavailable | Check your connection and the release asset, then retry. |

## Local verification

Run `node --test test/launch.test.js` from the repository root. The tests exercise the CLI against a simulated release index. The release workflow sets `EVE_LENS_TARBALL` to test the archive that will be published.

## Prepare a release

Release Please proposes a version and changelog on `main`. Use Conventional Commit squash titles, such as `feat(chat): preview sent files`. Use `fix` for user-facing fixes and `chore` for internal changes. The release PR changes the version. Publication runs separately.

1. Check that the npm version, lockfile and changelog match. Use **Workbench release** in **verify** mode to pack and test without staging.
2. After merging and passing checks, tag the tested commit on main as `vVERSION`. Select **stage** on main with that tag. The GitHub `npm` environment requires reviewer approval. The job stages the tested tarball with npm trusted publishing and stops. Prereleases use `next`, stable releases use `latest`.
3. Compare the workflow artifact digest with the staged version and check the channel and publisher. For a rehearsal, stop here. Staged content is private. Never approve a rehearsal.
4. Only for an authorized release, a maintainer approves that exact staging ID on npm with 2FA. This makes the package public.
5. Run **finalize** from main with the same tag. It rechecks the package, public npm integrity and channel before publishing the GitHub release. Stable releases also carry forward the compatibility index.

Use GitHub Actions trusted publishing for `hsiez/eve-lens`, workflow `release.yml`, environment `npm`. Configure the environment for main only. The workflow needs staging permission and uses no long-lived npm token. If approval or a registry check fails, inspect the existing stage and verified artifact before retrying. Never move a tag or overwrite a published version.
