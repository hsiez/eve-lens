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
const seconds = 24;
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
  [0, "menu"],
  [1.8, "file"],
  [2.6, "commands"],
  [4.4, "skills"],
  [6.2, "skill"],
  [6.9, "connections"],
  [8.8, "ready"],
  [9.5, "draft"],
  [11.4, "reply"],
  [14.9, "trace"],
  [17.2, "waterfall"],
  [19.9, "timeline"],
  [21.1, "result"],
];

const cursor = [
  [0, 505, 425],
  [0.45, 505, 425],
  [1.7, 362, 196],
  [1.9, 362, 196],
  [2.55, 417, 525],
  [3.4, 417, 525],
  [4.2, 378, 418],
  [6.1, 383, 385],
  [6.3, 383, 385],
  [7, 457, 454],
  [8.65, 365, 413],
  [8.9, 365, 413],
  [9.7, 520, 537],
  [11.25, 598, 581],
  [11.5, 598, 581],
  [13.3, 561, 439],
  [14.8, 309, 390],
  [14.9, 309, 390],
  [15, 216, 374],
  [15.7, 216, 374],
  [17.1, 355, 171],
  [17.4, 355, 171],
  [18.6, 314, 301],
  [19.8, 266, 329],
  [20.1, 266, 329],
  [21, 310, 447],
];

function framing(t) {
  if (t < 11.4) {
    const width = move(t, [
      [1.8, 400],
      [2.5, 352],
      [9.5, 352],
      [11.4, 360],
    ]);
    return [464 - width / 2, 622 - width * 1.25, width];
  }
  if (t < 14.9)
    return [
      284,
      move(t, [
        [11.4, 125],
        [12, 52],
      ]),
      360,
    ];
  if (t < 21.1) return [1, 147, 380];
  return [577, 201, 336];
}

function Scene({ t }) {
  const name = shots.filter(([start]) => start <= t).at(-1)[1];
  const [left, top, width] = framing(t);
  const position = (axis) =>
    move(
      t,
      cursor.map((point) => [point[0], point[axis]]),
    );
  const press = Math.max(
    0,
    ...[1.8, 6.2, 8.8, 11.4, 14.9, 17.2, 19.9].map(
      (at) => 1 - Math.abs(t - at) / 0.17,
    ),
  );
  return (
    <AbsoluteFill
      style={{
        transformOrigin: "top left",
        transform: `scale(${864 / width}) translate(${-left}px, ${-top}px)`,
      }}
    >
      <Img
        src={staticFile(name + ".png")}
        style={{ width: 928, height: 639, flexShrink: 0 }}
      />
      <svg
        width="17"
        height="21"
        viewBox="0 0 19 23"
        style={{
          position: "absolute",
          left: position(1),
          top: position(2),
          transformOrigin: "top left",
          transform: `scale(${1 - press * 0.24})`,
          opacity: move(t, [
            [0, 0],
            [0.4, 1],
            [2, 1],
            [2.5, 0],
            [4.6, 0],
            [5, 1],
            [11.5, 1],
            [11.75, 0],
            [13, 0],
            [13.4, 1],
            [14.9, 1],
            [14.94, 0],
            [15.2, 0],
            [15.5, 1],
            [20, 1],
            [20.6, 0],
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
  );
}

function Demo() {
  const t = useCurrentFrame() / fps;
  return (
    <AbsoluteFill>
      <Scene t={t} />
      {t > 23.5 && (
        <AbsoluteFill
          style={{
            opacity: move(t, [
              [23.5, 0],
              [23.95, 1],
            ]),
          }}
        >
          <Scene t={0} />
        </AbsoluteFill>
      )}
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
