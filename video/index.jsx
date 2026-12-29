import React from "react";
import {
  AbsoluteFill,
  Composition,
  Easing,
  Img,
  interpolate,
  registerRoot,
  staticFile,
  useCurrentFrame,
} from "remotion";

import { clicks, captureWidth, captureHeight } from "./clicks.mjs";
import { connector, prompt } from "./typing.mjs";

const fps = 24;
const seconds = 34;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" };
const ease = Easing.inOut(Easing.sin);
const move = (t, keys) =>
  interpolate(
    t,
    keys.map((k) => k[0]),
    keys.map((k) => k[1]),
    { ...clamp, easing: ease },
  );
const actions = Object.values(clicks);
const shots = [
  ...actions.map(({ at, shot }) => [at, shot]),
  [0, "trace"],
  [5.9, "commands"],
  [7.4, "skills"],
  ...connector.map(({ frame, image }) => [frame / fps, image]),
  [9.65, "connections"],
  ...prompt.map(({ frame, image }) => [frame / fps, image]),
  [14.9, "draft"],
  [28.9, "result"],
].sort(([a], [b]) => a - b);

const overview = [captureWidth / 2, captureHeight / 2, captureWidth];
const cameraMoves = [
  [0.62, 2.15, 747, 288, 614, -33],
  [1.88, 3.48, 367, 386, 346, 36],
  [3.34, 4.72, 347, 323, 370, 10],
  [4.95, 6.08, 337, 400, 316, 11],
  [11.32, 12.73, 384, 339, 414, 10],
  [15.16, 16.88, 668, 346, 414, 24],
  [16.65, 17.97, 647, 256, 434, 16],
  [18.18, 20.32, 366, 264, 400, -29],
  [20.64, 22.03, 192, 251, 382, 19],
  [23.38, 24.95, 783, 330, 526, -32],
  [25.14, 27.24, 553, 329, 365, 18],
  [27.56, 29.15, 226, 349, 409, -27],
  [28.88, 30.98, 450, 380, 366, 21],
  [31.55, 33.32, ...overview, 21],
];

const cursor = [
  [0, 545, 328],
  [0.66, 545, 328],
  [1.67, ...clicks.chat.point, 649, 102],
  [2, ...clicks.chat.point],
  [3.34, ...clicks.options.point, 490, 225],
  [3.87, ...clicks.options.point],
  [4.94, ...clicks.files.point, 328, 396],
  [5.49, ...clicks.files.point],
  [6.15, 298, 510, 212, 381],
  [8.08, 298, 510],
  [8.86, ...clicks.skill.point, 256, 472],
  [9.23, ...clicks.skill.point],
  [9.77, 311, 428, 312, 393],
  [10.57, 311, 428],
  [11.26, ...clicks.connection.point, 277, 449],
  [11.69, ...clicks.connection.point],
  [12.56, 399, 536, 302, 524],
  [15.41, 399, 536],
  [16.6, ...clicks.send.point, 571, 487],
  [16.94, ...clicks.send.point],
  [17.84, 702, 269, 823, 398],
  [18.33, 702, 269],
  [20.47, ...clicks.trace.point, 414, 392],
  [20.96, ...clicks.trace.point],
  [21.62, 118, 377, 159, 333],
  [22.15, 118, 377],
  [23.15, ...clicks.timeline.point, 202, 209],
  [23.65, ...clicks.timeline.point],
  [24.88, ...clicks.close.point, 788, 156],
  [25.24, ...clicks.close.point],
  [27.06, ...clicks.logs.point, 772, 267],
  [27.72, ...clicks.logs.point],
  [28.81, 301, 466, 467, 463],
  [29.5, 301, 466],
  [30.72, 546, 528, 399, 576],
  [31.98, 546, 528],
  [33.25, ...clicks.tree.point, 633, 295],
  [34, ...clicks.tree.point],
];

function cameraAt(t) {
  let [x, y, width] = overview;
  let [fromX, fromY, fromWidth] = overview;
  for (const [start, end, toX, toY, toWidth, bend] of cameraMoves) {
    if (t <= start) break;
    const dx = toX - fromX;
    const dy = toY - fromY;
    const u = Math.min(1, (t - start) / (end - start));
    const p = ease(u + 0.32 * u * (1 - u));
    const distance = Math.hypot(dx, dy);
    const arc = distance ? (4 * bend * p * (1 - p)) / distance : 0;
    x += p * dx - arc * dy;
    y += p * dy + arc * dx;
    width *= (toWidth / fromWidth) ** p;
    fromX = toX;
    fromY = toY;
    fromWidth = toWidth;
  }
  return [x, y, width];
}

function cursorAt(t) {
  const index = cursor.findIndex(([time]) => time > t);
  if (index < 0) return cursor.at(-1).slice(1, 3);
  const [start, x, y] = cursor[index - 1];
  const [end, toX, toY, controlX, controlY] = cursor[index];
  if (controlX === undefined) return [x, y];
  const u = (t - start) / (end - start);
  const progress = u ** 3 * (20 - 45 * u + 36 * u ** 2 - 10 * u ** 3);
  const arc = (from, control, to) =>
    (1 - progress) ** 2 * from +
    2 * (1 - progress) * progress * control +
    progress ** 2 * to;
  return [arc(x, controlX, toX), arc(y, controlY, toY)];
}

function Demo() {
  const t = useCurrentFrame() / fps;
  const name = shots.filter(([start]) => start <= t).at(-1)[1];
  const [cx, cy, width] = cameraAt(t);
  const [x, y] = cursorAt(t);
  const zoom = 864 / width;
  const press = Math.max(
    0,
    ...actions.map(({ at }) => ease(Math.max(0, 1 - Math.abs(t - at) / 0.16))),
  );
  return (
    <AbsoluteFill style={{ backgroundColor: "#1b1b1b" }}>
      <AbsoluteFill
        style={{
          transformOrigin: "top left",
          transform: `translate(432px,540px) scale(${zoom}) translate(${-cx}px,${-cy}px)`,
        }}
      >
        <Img
          src={staticFile(name + ".png")}
          style={{ width: captureWidth, height: captureHeight, flexShrink: 0 }}
        />
        <svg
          width="17"
          height="21"
          viewBox="0 0 19 23"
          style={{
            position: "absolute",
            left: x,
            top: y,
            transformOrigin: "top left",
            transform: `scale(${Math.max(1, 1.55 / zoom) * (1 - press * 0.24)})`,
            opacity: move(t, [
              [0, 0],
              [0.45, 1],
              [5.2, 1],
              [5.49, 0],
              [7.55, 0],
              [7.95, 1],
              [33.45, 1],
              [33.95, 0],
            ]),
          }}
        >
          <path
            d="M1 1L17 13L10 14L13 20L9 22L6 15L1 20Z"
            fill="white"
            stroke="#111"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
        </svg>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

function Root() {
  return (
    <Composition
      id="Lens"
      component={Demo}
      width={864}
      height={1080}
      fps={fps}
      durationInFrames={seconds * fps}
    />
  );
}
registerRoot(Root);
