# Lens mobile video

The website serves the rendered MP4 and JPEG directly. Remotion is only needed to regenerate them.

1. Install the frontend and website dependencies and build the site as described in [the website guide](../website/README.md). For the capture build only, use `NEXT_PUBLIC_LENS_CAPTURE=1 npm run build` in `website` to enable sample skills, connections and a scripted reply. Start the production server on port 3000.
2. In this directory, run `npm ci`. Use the frontend Playwright installation to install Chromium with `(cd ../frontend && npx playwright install chromium)` or set `CHROME` to a local Chromium executable.
3. Run `npm run capture` to capture the local sample workbench at 2× resolution in a 1280 × 960 desktop viewport. Set `LENS_URL` to override the local address. Use the marketing site with synthetic data only.
4. Run `npm run render` and `npm run poster`. To reuse local Chromium, append `-- --browser-executable="$CHROME"` to each command.
5. Review the loop at phone width. The camera positions and pointer in `index.jsx` use coordinates in the captured workbench, so changes to the UI can require reframing. Commit the rendered files in `website/public`. Intermediate PNGs remain local.

The camera follows a single desktop layout throughout the 34-second loop. Each move in `index.jsx` uses `[start, end, centerX, centerY, width, bend]`. Times are in seconds. Width and bend are in workbench pixels. Bend sets the signed distance from the straight path at its midpoint. Overlap adjacent intervals to carry momentum through a turn, or leave a gap to hold the frame. The camera reaches peak speed early so it has more time to settle. The 1054 × 639 workbench sits on the same plain surface as the live demo. The first and last frames show the same trace with the pointer hidden. The video has no audio track.

Cursor keyframes use `[seconds, x, y, controlX, controlY]`. The control point bends the incoming quadratic Bézier path. Repeat the previous position without a control point to hold before a click. Each movement accelerates from rest, reaches peak speed at 40% of the interval, then settles on the target. The camera eases position and log zoom separately from the pointer.

The character timings in `typing.mjs` are absolute frame numbers at 24 fps. Each entry captures the real composer after a single keystroke, including spaces. Keep one frame number per character and leave enough time to read the draft before the camera moves to Send.
