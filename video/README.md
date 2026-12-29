# Lens mobile video

Regenerate the website’s silent 34-second loop only when the demo changes. Use synthetic marketing data throughout. The site serves the MP4 and JPEG directly without Remotion.

## Terminal 1 — Start the capture site

In `website/`, build with the capture flag to enable sample skills, connections and a scripted reply. Use this flag only for capture.

```sh
npm ci --prefix ../frontend
npm ci
NEXT_PUBLIC_LENS_CAPTURE=1 npm run build
npm run start
```

Leave the server running on port 3000.

## Terminal 2 — Capture and render

In `video/`, run `npm ci`. Install Chromium with `(cd ../frontend && npx playwright install chromium)` or set `CHROME` to a local Chromium executable.

1. Run `npm run capture` for a 1280 × 960 desktop viewport at 2× resolution. Set `LENS_URL` if the local address differs.
2. Run `npm run render` for the MP4 and `npm run poster` for the JPEG. To reuse local Chromium, append `-- --browser-executable="$CHROME"` to each command.
3. [Review playback](../website/README.md#check-the-demo) at phone width. Check that the pointer lands on each target and the loop restarts without a jump.
4. Commit `website/public/lens-demo.mp4` and `website/public/lens-demo.jpg`. Keep intermediate PNGs local.

## Adjust framing in `index.jsx`

The camera and pointer use coordinates from the captured workbench. Recheck both after layout changes.

The camera follows a single desktop layout throughout the 34-second loop. Each move in `index.jsx` uses `[start, end, centerX, centerY, width, bend]`. Times are in seconds. Width and bend are in workbench pixels. Bend sets the signed distance from the straight path at its midpoint. Overlap adjacent intervals to carry momentum through a turn, or leave a gap to hold the frame. The camera reaches peak speed early so it has more time to settle. The 1038 × 599 workbench sits on the same plain surface as the live demo. The first and last frames show the same trace with the pointer hidden. The video has no audio track.

### Pointer

Cursor keyframes use `[seconds, x, y, controlX, controlY]`. The control point bends the incoming quadratic Bézier path. Repeat the previous position without a control point to hold before a click. Each movement accelerates from rest, reaches peak speed at 40% of the interval, then settles on the target. The camera eases position and log zoom separately from the pointer.

### Typing

The character timings in `typing.mjs` are absolute frame numbers at 24 fps. Each entry captures the real composer after a single keystroke, including spaces. Keep one frame number per character and leave enough time to read the draft before the camera moves to Send.

## Check the recording and social preview

The capture and render share the click targets in `clicks.mjs`. Capture checks the screenshot size and clicks each visible control at its recorded position. If a check fails after a layout change, measure the new bounds and review the camera moves before rendering.

Run `npm run social` after capture to rebuild the shared Open Graph and X image from the trace screenshot. Check the crop at 1200 × 630. Update the image URL in `website/app/site.ts` when the artwork changes so crawlers can fetch a fresh copy.
