# Run Lens from source

Use a checkout of [eve-lens](https://github.com/hsiez/eve-lens) and Node.js 24.15 or newer in the 24.x line for the development tools. Run commands from the repository root.

## Install once

```sh
npm ci
npm --prefix frontend ci
```

## Choose a project

**Your own eve project** — Replace the path with a trusted project that has a [supported eve version](../src/eve-versions.json).

```sh
npm run build:ui
npm start -- --project /absolute/path/to/eve-project
```

**Fixture preview** — Run `npm run dev:ui` and open [staging](http://127.0.0.1:5173/staging.html) to explore sample traces without a model.

## Try a live agent

First [install the workbench dependencies](#install-once) from the repository root.

Use the [example project](https://github.com/hsiez/eve-lens/tree/main/examples/live-agent) to see a real tool call. Messages and tool results go to ChatGPT and count toward subscription usage.

1. Check that Codex CLI is on your PATH with `codex login status`. Run `codex login` if needed.
2. Install the example’s pinned eve version with `npm --prefix examples/live-agent ci`.
3. Run `npm run dev:live`. Lens builds the UI and opens the workbench.
4. Choose **New chat** and ask “Use get_time to show the current time in UTC and Tokyo.”
5. Open **View trace** on the reply. Look for the model calls and the UTC clock result.

The example disables optional default tools and exposes a read-only clock. It stores sessions and traces in the example’s ignored `.eve/` directory. Automated tests use a deterministic fixture and need no provider login.

## Verification

Install the website dependencies once with `npm --prefix website ci` for the lint checks.

| What to check | Command from the repository root |
| --- | --- |
| Code, design decisions, effects, docs links and generated tokens | `npm run lint` |
| Effects and resources that need human review | `npm run lint:audit` |
| Backend only | `npm test` |
| Lint followed by backend and frontend unit tests | `npm run test:all` |
| Packaged CLI, app assets, authentication and shutdown across supported versions | `node scripts/verify-pack.js` |

See the [quality policy](https://github.com/hsiez/eve-lens/blob/main/docs/design-system/linting.md) for test selection, review criteria and CI checks.

### Test with an installed eve

Point the test runner at the project’s dependency folder. Install Chromium once for the playground check.

```sh
export EVE_LENS_TEST_NODE_MODULES=/absolute/path/to/project/node_modules
npm test
npm --prefix frontend exec -- playwright install chromium
npm run test:playground
```

The playground check builds the app and drives eve’s React hook against the deterministic fixture. It covers lazy session creation, streaming, independent tabs, draft retention, closing without cancellation and accessibility in both themes.

## eve release compatibility

Lens uses internal eve discovery and hosting APIs. Only exact versions in the [production allowlist](../src/eve-versions.json) can launch.

| Goal | Command |
| --- | --- |
| Check every supported version | `npm run test:eve-compatibility` |
| Probe one candidate in an isolated adapter copy | `npm run test:eve-compatibility -- 1.21.0` |
| Probe the latest stable and most recently published prerelease | `npm run test:eve-compatibility -- --discover` |

Every run checks the baseline first, even when you request a specific candidate. The baseline job installs the fixture from its committed lockfile. Real eve runs discovery, chat, replay and trace checks. A local model catalog response and deterministic model keep test fetches on loopback.

Baseline and manual version checks fail on failed or skipped probes. Scheduled discovery and PRs that change the harness report advisory candidate results in the workflow summary. Probes leave production support unchanged.

### Promote a passing version

1. Update the fixture manifest and lockfile together. Dependabot can propose bumps for release channels npm can track.
2. Add the exact version to the allowlist in the same PR. Keep earlier versions while their probes pass.
3. Run `node scripts/verify-pack.js` from the Lens repository root. It installs the packaged CLI in a temporary directory outside the test project.

If a probe fails, keep the last passing support while adapting Lens. Report regressions or missing public APIs upstream. Track any temporary fork’s pinned revision and removal condition in the upgrade issue.

## Find the right guide

- [Workbench components and browser checks](https://github.com/hsiez/eve-lens/blob/main/frontend/README.md)
- [Terminal states and feedback](design-system/cli.md)
- [Website and interactive demo](https://github.com/hsiez/eve-lens/blob/main/website/README.md)
- [Mobile demo capture](https://github.com/hsiez/eve-lens/blob/main/video/README.md)
- [Release process](../installer/README.md#prepare-a-release)
