# Lens website

Next.js marketing site and interactive UI preview for Lens. The preview
uses synthetic data and a canned chat response; it does not call an LLM or eve.
Demo messages and attachments stay in browser memory until the chat is discarded
or the page reloads. The demo checks the combined 5 MB limit per message before
reading any file contents.

Follow the [shared tooltip guidelines](../frontend/README.md#when-to-use-tooltips) for marketing controls and the interactive preview. Use `eve-lens-ui` controls for icon-only actions and hints that reveal additional detail.

## Local development

From this directory:

```sh
npm ci --prefix ../frontend
npm ci
npm run dev
```

Open <http://localhost:3000>. To make a production build locally:

```sh
npm run build
npm run start
```

## Shared workbench UI

The `eve-lens-ui` local package points to `../frontend`. Its package exports expose
the reusable components and design-system stylesheet. Add components to that
package boundary when the website needs them. Marketing styles live in
`app/demo.css`, and their decisions live in `../frontend/tokens/decisions`.

Below 52rem wide or on coarse-pointer screens under 32rem tall, the silent 4:5 demo loops while fully inside the viewport’s safe area. Scrolling it partially offscreen returns it to the opening desktop overview.
Tap the loop or press Space while focused to pause or resume. With reduced motion enabled, playback starts only on request.
See [the video project](../video/README.md) to recapture and render it.

On wider screens the demo keeps the three sample tabs pinned. The plus button uses the shared
`TabHome` launcher and workspace reducer. Fresh chats let visitors choose an
agent and use canned replies. Only the recorded sample reply links to its trace.

With the website running, check desktop navigation and mobile playback from the
repository root using `node frontend/scripts/check-marketing-demo.mjs`. The
script accepts an optional local URL when the site runs on a different port.
Set `CHROME` to a local Chromium executable with H.264 support if the bundled browser cannot play the MP4.

## Published beta

The site uses `app/beta.json` for the npm link, requirements, structured data and
`/llms.txt`. The release commit can reach main before npm approval. After the
package is public, check `npm view h5-lens@next version` and copy the matching
tag’s `src/eve-versions.json` into the `eveVersions` field when updating `version`.
Check the deployed footer and guide against the published package.

## Vercel

Create a Vercel project for this repository and set **Root Directory** to
`website`. Use the detected Next.js framework defaults:

- Install command: `npm ci --prefix ../frontend && npm ci`
- Build command: `npm run build`
- Output directory: leave blank for Next.js

The site uses the local `eve-lens-ui` package from `../frontend`, so the complete
Git repository must be available during install and build.
