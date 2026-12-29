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
const shots = [
  [0, "trace"],
  [1.8, "start"],
  [3.45, "menu"],
  [5.1, "file"],
  [5.9, "commands"],
  [7.4, "skills"],
  [9, "skill"],
  ...connector.map(({ frame, image }) => [frame / fps, image]),
  [9.65, "connections"],
  [11.4, "ready"],
  ...prompt.map(({ frame, image }) => [frame / fps, image]),
  [14.9, "draft"],
  [16.7, "reply"],
  [20.8, "trace"],
  [23.3, "waterfall"],
  [27.6, "timeline"],
  [28.9, "result"],
  [33.4, "trace"],
];

const captureWidth = 1038;
const captureHeight = 599;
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
  [23.42, 25.45, 247, 329, 494, 12],
  [25.05, 27.24, 553, 329, 365, -30],
  [27.56, 29.15, 226, 349, 409, -27],
  [28.88, 30.98, 450, 380, 366, 21],
  [31.55, 33.32, ...overview, 21],
];

const cursor = [
  [0, 545, 328],
  [0.66, 545, 328],
  [1.67, 799, 30, 649, 102],
  [2, 799, 30],
  [3.34, 224, 557, 490, 225],
  [3.87, 224, 557],
  [4.94, 247, 172, 328, 396],
  [5.49, 247, 172],
  [6.15, 298, 510, 212, 381],
  [8.08, 298, 510],
  [8.86, 266, 361, 256, 472],
  [9.23, 266, 361],
  [9.77, 311, 428, 312, 393],
  [10.57, 311, 428],
  [11.26, 251, 390, 277, 449],
  [11.69, 251, 390],
  [12.56, 399, 536, 302, 524],
  [15.41, 399, 536],
  [16.6, 814, 557, 571, 487],
  [16.94, 814, 557],
  [17.84, 702, 269, 823, 398],
  [18.33, 702, 269],
  [20.47, 204, 341, 414, 392],
  [20.96, 204, 341],
  [21.62, 118, 377, 159, 333],
  [22.15, 118, 377],
  [23.15, 355, 191, 202, 209],
  [23.65, 355, 191],
  [24.59, 88, 349, 156, 190],
  [25.24, 88, 349],
  [27.06, 521, 349, 307, 245],
  [27.72, 521, 349],
  [28.81, 301, 466, 467, 463],
  [29.5, 301, 466],
  [30.72, 546, 528, 399, 576],
  [31.98, 546, 528],
  [33.25, 1009, 191, 633, 295],
  [34, 1009, 191],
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
    ...[1.8, 3.45, 5.1, 9, 11.4, 16.7, 20.8, 23.3, 27.6, 33.4].map((at) =>
      ease(Math.max(0, 1 - Math.abs(t - at) / 0.16)),
    ),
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
