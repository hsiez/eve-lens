# Lens website

Run the Next.js site locally to try the interactive preview. The demo uses synthetic data and canned replies without contacting eve or a model.

## Local development

Run these commands from `website/`.

```sh
npm ci --prefix ../frontend
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). For a production preview, stop the dev server with **Ctrl+C**, run `npm run build` and start it with `npm run start`.

## Check the demo

With the site running, open a second terminal at the repository root.

```sh
node frontend/scripts/check-marketing-demo.mjs
```

Append the local URL if the port differs. Set `CHROME` to a Chromium executable with H.264 support if the bundled browser cannot play the MP4.

| Screen | Expected behavior |
| --- | --- |
| Desktop | Three sample tabs stay pinned. The plus button opens the shared `TabHome` launcher. Visitors can pick an agent and get canned replies. Only the recorded sample reply links to a trace. |
| Below 52rem wide or coarse pointer under 32rem tall | The silent 4:5 loop plays inside the viewport’s safe area. Scrolling it partly offscreen restores the opening desktop overview. |
| Reduced motion | Playback starts only on request. |

Tap the video or focus it and press Space to pause or resume. [Regenerate the video and poster](../video/README.md) after visual changes.

## Shared workbench UI

The `eve-lens-ui` local package points to `../frontend`. Its package exports expose
the reusable components and design-system stylesheet. Add components to that
package boundary when the website needs them. Marketing styles live in
`app/demo.css`, and their decisions live in `../frontend/tokens/decisions`.

Use the shared workspace reducer for demo tabs. Follow the [tooltip guidelines](../frontend/README.md#when-to-use-tooltips) for icon-only actions and hints that reveal additional detail.

## Published beta

Wait for npm approval before updating `app/beta.json`. The release commit can reach main earlier.

1. Run `npm view h5-lens@next version` to confirm the public beta.
2. Set `version` and copy the matching tag’s `src/eve-versions.json` into `eveVersions`.
3. Check the deployed footer, guide, npm link, structured data and `/llms.txt` against the published package.

## Vercel

Create a Vercel project for this repository and set **Root Directory** to
`website`. Use the detected Next.js framework defaults:

- Install command: `npm ci --prefix ../frontend && npm ci`
- Build command: `npm run build`
- Output directory: leave blank for Next.js

The site uses the local `eve-lens-ui` package from `../frontend`, so the complete
Git repository must be available during install and build.
