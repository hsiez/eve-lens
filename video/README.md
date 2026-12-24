# Lens mobile video

The website serves the rendered MP4 and JPEG directly. Remotion is only needed to regenerate them.

1. Install the frontend and website dependencies and build the site as described in [the website guide](../website/README.md). For the capture build only, use `NEXT_PUBLIC_LENS_CAPTURE=1 npm run build` in `website` to enable sample skills, connections and a scripted reply. Start the production server on port 3000.
2. In this directory, run `npm ci`. Use the frontend Playwright installation to install Chromium with `(cd ../frontend && npx playwright install chromium)` or set `CHROME` to a local Chromium executable.
3. Run `npm run capture` to capture the local sample workbench at 3× resolution. Set `LENS_URL` to override the local address. Use the marketing site with synthetic data only.
4. Run `npm run render` and `npm run poster`. To reuse local Chromium, append `-- --browser-executable="$CHROME"` to each command.
5. Review the loop at phone width. The camera positions and pointer in `index.jsx` use coordinates in the captured workbench, so changes to the UI can require reframing. Commit the rendered files in `website/public`. Intermediate PNGs remain local.

The capture script narrows the reading column, stages the sample prompt in the composer, and adjusts the inspector width for the final close-up. The video has no audio track.
