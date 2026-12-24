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

const fps = 24;
const seconds = 32;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" };
const ease = Easing.bezier(0.45, 0, 0.18, 1);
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
  [9.65, "connections"],
  [11.4, "ready"],
  [12.1, "draft"],
  [14.7, "reply"],
  [18.8, "trace"],
  [21.3, "waterfall"],
  [25.6, "timeline"],
  [26.9, "result"],
  [31.4, "trace"],
];

const overview = [527, 319.5, 1054];
const camera = [
  [0, ...overview],
  [0.75, ...overview],
  [1.8, 747, 288, 614],
  [3.35, 375, 410, 346],
  [3.5, 375, 410, 346],
  [4.6, 355, 347, 370],
  [5.05, 355, 347, 370],
  [5.85, 345, 424, 316],
  [11.35, 345, 424, 316],
  [12.55, 392, 363, 414],
  [13.25, 392, 363, 414],
  [14.6, 676, 370, 414],
  [14.7, 676, 370, 414],
  [15.65, 647, 256, 434],
  [16.25, 647, 256, 434],
  [17.9, 366, 264, 400],
  [18.75, 366, 264, 400],
  [19.8, 192, 291, 382],
  [21.5, 192, 291, 382],
  [22.85, 247, 312, 494],
  [23.2, 247, 312, 494],
  [24.9, 553, 312, 365],
  [25.65, 553, 312, 365],
  [26.8, 226, 373, 409],
  [27.3, 226, 373, 409],
  [28.65, 450, 404, 366],
  [29.65, 450, 404, 366],
  [31.2, ...overview],
  [32, ...overview],
];

const cursor = [
  [0, 545, 328],
  [0.55, 545, 328],
  [1.7, 807, 30],
  [1.86, 807, 30],
  [3.32, 232, 581],
  [3.53, 232, 581],
  [4.96, 255, 196],
  [5.15, 255, 196],
  [5.9, 306, 534],
  [7.6, 306, 534],
  [8.9, 274, 385],
  [9.1, 274, 385],
  [9.7, 319, 452],
  [11.3, 259, 414],
  [11.5, 259, 414],
  [12.7, 407, 560],
  [14.6, 822, 581],
  [14.8, 822, 581],
  [15.8, 702, 269],
  [16.3, 702, 269],
  [18.66, 212, 341],
  [18.85, 212, 341],
  [19.63, 118, 360],
  [21.2, 355, 171],
  [21.4, 355, 171],
  [22.65, 88, 333],
  [23, 88, 333],
  [25.3, 525, 329],
  [25.65, 525, 329],
  [26.7, 301, 492],
  [28.9, 546, 552],
  [29.8, 546, 552],
  [31.3, 1000, 171],
  [31.45, 1000, 171],
];

function coordinates(t, keys) {
  return keys[0].slice(1).map((_, i) =>
    move(
      t,
      keys.map((row) => [row[0], row[i + 1]]),
    ),
  );
}

function Demo() {
  const t = useCurrentFrame() / fps;
  const name = shots.filter(([start]) => start <= t).at(-1)[1];
  const [cx, cy, width] = coordinates(t, camera);
  const [x, y] = coordinates(t, cursor);
  const zoom = 864 / width;
  const press = Math.max(
    0,
    ...[1.8, 3.45, 5.1, 9, 11.4, 14.7, 18.8, 21.3, 25.6, 31.4].map(
      (at) => 1 - Math.abs(t - at) / 0.16,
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
          style={{ width: 1054, height: 639, flexShrink: 0 }}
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
              [5.75, 0],
              [7.55, 0],
              [7.95, 1],
              [31.45, 1],
              [31.95, 0],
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
