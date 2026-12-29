# Launch Lens

Run the beta from a trusted project with Node.js 24 or later and eve 1.21.0, 1.25.0 or 1.28.0 installed.

```sh
npx h5-lens@next
```

npm may ask to cache Lens. The workbench opens in your browser. Keep the launch link private and press **Ctrl+C** to stop.

**Before opening +** in chat, check that you trust the project. eve can run code and install sandbox dependencies. See [what Lens runs and stores](runtime.md).

[Connect a model](#connect-a-model) · [Launch options](#launch-options) · [Fix a launch problem](#recovery) · [Prepare a release](#prepare-a-release)

## Run without installing

For a private build, replace the archive path with the file you received.

```sh
npx --package=/absolute/path/to/h5-lens-VERSION.tgz h5-lens
```

Append `login` or any launch option to that same command. Both launch methods leave existing installs and old caches alone. There’s no Lens dependency to uninstall. Keep eve’s `.eve/` recordings.

## Compatibility

Lens checks the project’s installed eve version first.

- **Supported** — Launch continues without a release lookup.
- **Unsupported** — Lens checks the stable compatibility index for an exact one-off command such as `npx h5-lens@0.2.0`. It exits without replacing dependencies.
- **Missing index** — Lens lists supported versions and links to all releases, including betas.

## Connect a model

Run `npx h5-lens@next login` in an interactive terminal to connect or switch providers. For a private build, append `login` to the archive command.

1. Choose an agent if several workspace members need setup. The connection is shared at the project root.
2. Choose a provider. Enter keys only at eve’s masked prompt.
3. Retry your message. If the server still reports a missing connection, save your draft and restart the eve server and Lens. This ends the current Lens session.

eve’s [local login flow](https://eve.dev/docs/guides/dev-tui) can update the agent’s model, save the project connection and set the machine’s default connection.

### Skip the provider menu

| Connection | Command |
| --- | --- |
| Vercel account | `npx h5-lens@next login vercel` |
| AI Gateway API key | `npx h5-lens@next login vercel-api-key` |
| ChatGPT subscription | `npx h5-lens@next login chatgpt` |
| OpenAI API key | `npx h5-lens@next login openai-api-key` |
| Anthropic API key | `npx h5-lens@next login anthropic-api-key` |

### When setup appears

Interactive startup checks for missing credentials without sending a message or validating every key with its provider. **Skip for now** lets you browse traces. Lens offers setup again next time if credentials are still missing.

Lens skips this check for running eve servers, `--eve-headers` and custom or dynamic models it cannot identify. JSON, CI, redirected input or output and `--non-interactive` skip prompts.

Before the first send in a new chat, Lens checks the model status. A disconnected Gateway or signed-out ChatGPT model leaves the draft in the composer. Type `/login` for a command to run in another terminal. Other models and unknown statuses follow eve’s normal send path.

## Launch options

Run `npx h5-lens@next --help` for all options.

| Goal | Option |
| --- | --- |
| Select another project | `--project PATH` defaults to the current directory |
| Choose a port | `--port PORT` or `--port 0` for a free port |
| Keep the browser closed | `--no-open` |
| Skip prompts, motion and browser launch | `--non-interactive` |
| Simplify terminal output | Set `NO_COLOR=1` for monochrome, `NO_MOTION=1` for static progress or both for plain text |

### Automate startup

```sh
npx h5-lens@next --json --no-open
```

Redirected output and `--json` produce one line with `url`, `browserUrl`, `token`, `project` and `eveVersion`. Keep the token and browser URL out of shared logs. See [API authentication](runtime.md#protect-the-launch-link) and [terminal states](../docs/design-system/cli.md).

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
