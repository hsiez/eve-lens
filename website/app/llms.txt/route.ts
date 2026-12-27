import { name } from "../../../package.json";
import { eveVersions, feedback, release, repository, site, version } from "../site";

export function GET() {
  return new Response(`# Lens

> Lens is an independent, open-source local GUI for eve agents. It runs on your machine. The website demo uses sample data.

## Run the beta

- Lens version ${version} requires Node.js 24 or later.
- Supported eve versions are ${eveVersions.join(", ")}. Check the project's installed version first.
- Run \`npx ${name}@next\` from the root of a trusted eve project. Stop Lens with Ctrl+C.
- Search recorded OpenTelemetry traces without signing in. Inspect tool calls, timing and JSON in the trace viewer.
- Chat uses the project's eve runtime and model provider. A live run may send data to the provider and edit project files.
- Keep the local launch URL and token private. Remove credentials and private trace data from bug reports.

## Resources

- [Product demo](${site}/)
- [Launch and usage](${repository}#launch)
- [Model setup](${repository}/blob/main/installer/README.md#connect-a-model)
- [npm package](${release})
- [Source code](${repository})
- [Changelog](${repository}/blob/main/CHANGELOG.md)
- [Send beta feedback](${feedback})
`, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
