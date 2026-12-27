# Launch Lens

Use Node.js 24 or later in a project with eve 1.21.0, 1.25.0 or 1.28.0 already installed. Create the eve project first.

## Run without installing

From a trusted eve project, use the supplied archive. Replace the example path with your file.

```sh
npx --package=/absolute/path/to/h5-lens-VERSION.tgz h5-lens
```

Use `npx h5-lens@next` for the published Lens beta. npm may prompt before downloading to its cache. To run another command with a private archive, append it to the archive invocation, for example `login`.

Keep the launch link private. Press Ctrl+C to stop. There is no Lens dependency to uninstall. The search index is temporary. Existing installs and old caches are left alone. Keep eve’s `.eve/` recordings.

Opening **+** can start eve and run project code. eve may install sandbox dependencies or write model settings. Lens uses a temporary startup lock when starting or attaching to eve. See [execution and trust](../README.md#execution-and-trust).

## Compatibility

Launch checks the installed eve version against the running copy of Lens. A match skips the release lookup. On a mismatch, Lens checks the stable compatibility index and suggests an exact one-off command, such as `npx h5-lens@0.2.0`. It exits without replacing dependencies. If the stable index is missing, Lens lists the versions it supports and links to all releases, including betas.

## Connect a model

The examples below use the beta. For a private archive, append `login` to the original archive command.

Interactive launch checks whether eve needs credentials for the configured model.

Choose a provider in the terminal or select **Skip for now** to browse traces. If you skip, Lens offers setup on the next start while credentials are missing. In a workspace, choose the agent if several need setup. The connection is shared at the project root. eve can update the chosen agent’s model.

The check uses eve’s credential resolution without sending a chat message. It skips custom or dynamic models it cannot identify, running eve servers and launches with `--eve-headers`. It does not validate every key with the provider. JSON, CI, redirected input or output and `--non-interactive` never prompt. Use `npx h5-lens@next login` to reconnect or switch providers.

| Connection | Command |
| --- | --- |
| Vercel account | `npx h5-lens@next login vercel` |
| AI Gateway API key | `npx h5-lens@next login vercel-api-key` |
| ChatGPT subscription | `npx h5-lens@next login chatgpt` |
| OpenAI API key | `npx h5-lens@next login openai-api-key` |
| Anthropic API key | `npx h5-lens@next login anthropic-api-key` |

eve runs its [local login flow](https://eve.dev/docs/guides/dev-tui). Enter keys only at eve’s masked prompt. eve can update the agent’s model, save the project connection and set the machine’s default connection. Login requires an interactive terminal.

In chat, `/login` shows the command to copy into another terminal. Retry your message after connecting. If the running server still reports a missing connection, save your draft and restart the eve server and Lens. A restart ends the current Lens session.

## Launch options

Use `--project PATH` to choose an eve project, `--no-open` to skip browser launch or `--non-interactive` to skip prompts, motion and browser launch. Run `npx h5-lens@next --help` for all options. Use `--json --no-open` for automation. Keep the launch token private.

## Recovery

| Problem | Next step |
| --- | --- |
| eve is missing | Follow the [eve setup guide](https://eve.dev/docs/getting-started) in your project. Lens leaves setup to you. |
| No tested release | Check the [release notes](https://github.com/hsiez/eve-lens/releases) for supported eve versions. Lens never selects a nearby version. |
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
