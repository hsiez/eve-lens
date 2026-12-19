# Eve Lens installer

Use Node.js 24 or later in a project with Eve 1.21.0 already installed. Eve Lens leaves Eve setup to you.

## Private installation

Run `npm ci`, `npm --prefix frontend ci`, then `npm pack` in the Eve Lens checkout. Use the archive path printed by npm. In your Eve project run

```sh
npm install --save-dev /absolute/path/to/eve-lens-0.1.0.tgz
npx eve-lens start
```

## Registry installation

These commands require a published package and stable compatibility index. Use the private archive until both are available.

```sh
npx eve-lens install
npx eve-lens start
```

The installer reads your installed Eve version and looks up its exact match in the [latest stable compatibility index](https://github.com/hsiez/eve-lens/releases/latest/download/eve-compatibility.json). It pins Eve Lens in `devDependencies` and preserves existing installs in `dependencies`. It checks Eve again after npm finishes.

From `agent/`, `agents/`, or `agents/<name>/agent/`, install looks for the nearest package.json along the [Eve project layout](https://eve.dev/docs/concepts/project-structure). An inferred parent must declare Eve. Use `--project PATH` to select the project root from elsewhere. Starting a specific workspace member keeps that member selected.

## Upgrade

Preview changes with `npx eve-lens install --dry-run`. Rerun `npx eve-lens install` to apply the recommendation. If the installed version and pin already match, nothing changes. If the pin matches but the package is missing, the same command reinstalls it.

An older Eve version can require an older Eve Lens release. Review the preview, then use `npx eve-lens install --allow-downgrade` to accept that change. Approval lets npm replace a newer eve-lens installation or pin and update the lockfile. It applies only to eve-lens. Run `npx eve-lens --version` to check the installed version.

When you run `npx eve-lens start` after changing Eve, a compatible workbench starts without checking for updates. If the installed workbench does not support Eve, an interactive terminal checks the stable index. When a newer compatible version is available, press Enter or Y to update the project and restart with the original arguments, or N to leave the project unchanged. Scripts without an interactive terminal receive a recovery command and a nonzero exit status. A missing recommendation leaves the project unchanged.

Use `--no-color` for unstyled output or `--non-interactive` to skip prompts, animation and browser launch. For automation, `npx eve-lens install --dry-run --json` prints the proposed outcome without writing files. The result goes to stdout and errors go to stderr.

## Recovery

| Problem | Next step |
| --- | --- |
| Eve is missing | Follow the [Eve setup guide](https://eve.dev/docs/getting-started) in your project. eve-lens leaves setup to you. |
| Lockfile mismatch | Check the declared Eve range and package-lock.json. If the lockfile is correct, run `npm ci` to restore dependencies. |
| No tested release | Check the [latest release](https://github.com/hsiez/eve-lens/releases/latest) for supported Eve versions. The installer never selects a nearby version. |
| Index unavailable | Check your connection and the release asset, then retry. |
| npm failed | Review npm’s output and any changes to package.json and package-lock.json before retrying. |

## Local verification

Run `node --test test/installer.test.js` from the repository root. The tests exercise the CLI against a temporary npm registry. The release workflow sets `EVE_LENS_TARBALL` to test the archive that will be published.

## Prepare a release

Release Please proposes a version and changelog on `main`. Use Conventional Commit squash titles, such as `feat(chat): preview sent files`. Use `fix` for user-facing fixes and `chore` for internal changes. The release PR changes the version. Publication runs separately.

1. Review the release PR. For the first release, move the historical `Unreleased` notes into the proposed version section. Keep the Git history intact.
2. Run **Workbench release** with **Publish** off. The workflow checks the version, packs Eve Lens, exercises the install command against a local registry, and verifies the installed workbench CLI in each supported Eve fixture. The Actions run includes the tarball and proposed release notes.
3. For an approved release, merge the release PR and push a matching Git tag on that commit. Run **Workbench release** from `main` with that tag and **Publish** on.
4. The workflow publishes the verified `eve-lens` tarball to npm, then publishes the matching GitHub Release. Stable releases carry `eve-compatibility.json` forward and update the Eve versions tested in this run. Prereleases use the npm `next` channel.

Configure npm Trusted Publishing for `.github/workflows/release.yml` and the `npm` environment before using the live workflow. An unpublished npm name may need an initial authorized publication before Trusted Publishing can be configured. GitHub Actions needs permission to create pull requests before Release Please can open one. The release workflow clears the pending label after publication so Release Please can propose the next version.

If npm succeeds and GitHub fails, rerun the failed jobs to reuse the verified tarball. If another stable release has landed, verify a fresh release plan before publishing. The npm job checks registry integrity on retry and skips matching versions. GitHub resumes an existing draft and publishes it after the compatibility asset uploads. If a fresh build produces different bytes, use the original verified artifact. Do not move the tag, overwrite an npm version, or replace the index on a published release.
