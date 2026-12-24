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
const seconds = 22;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" };
const ease = Easing.bezier(0.45, 0, 0.18, 1);
const move = (t, keys) =>
  interpolate(
    t,
    keys.map((k) => k[0]),
    keys.map((k) => k[1]),
    { ...clamp, easing: ease },
  );
const chapters = [
  ["Agent chat", "Verify a deployment", 0, 9],
  ["Trace view", "Follow the tool call", 9, 14.5],
  ["Span inspector", "Check the response", 14.5, 22],
];

function Pointer({ x, y, t }) {
  const click = Math.max(
    ...[1.45, 5, 9, 12.7].map((at) => 1 - Math.abs((t - at) / 0.38)),
  );
  const ripple = Math.max(0, click);
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        opacity: move(t, [
          [0, 0],
          [0.32, 1],
          [5.2, 1],
          [5.5, 0],
          [7, 0],
          [7.35, 1],
          [13.6, 1],
          [14.4, 0],
        ]),
        transform: "scale(" + (1 - ripple * 0.18) + ")",
        transformOrigin: "0 0",
      }}
    >
      {ripple > 0 && (
        <div
          style={{
            position: "absolute",
            width: 42,
            height: 42,
            left: -21,
            top: -21,
            border: "2px solid #9ccfff",
            borderRadius: "50%",
            opacity: ripple,
            transform: "scale(" + (1.4 - ripple) + ")",
          }}
        />
      )}
      <svg
        width="19"
        height="23"
        viewBox="0 0 19 23"
        style={{ filter: "drop-shadow(0 2px 3px #0009)" }}
      >
        <path
          d="M1 1L17 13L10 14L13 20L9 22L6 15L1 20Z"
          fill="white"
          stroke="#111"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

function Demo() {
  const t = useCurrentFrame() / fps;
  const chapter = t < 9 || t >= 21.4 ? 0 : t < 14.5 ? 1 : 2;
  const [label, title] = chapters[chapter];
  const zoom = move(t, [
    [0, 0.36],
    [1.5, 0.36],
    [2.65, 1],
    [8.96, 1],
    [9.75, 0.45],
    [10.15, 0.45],
    [11.25, 0.96],
    [13.8, 0.96],
    [15.2, 1],
    [19.9, 1],
    [21.35, 0.36],
  ]);
  const x = move(t, [
    [0, 464],
    [5, 464],
    [6, 457],
    [9, 457],
    [9.75, 375],
    [10.15, 375],
    [11.25, 176],
    [13.8, 176],
    [15.2, 755],
    [19.9, 755],
    [21.35, 464],
  ]);
  const y = move(t, [
    [0, 319],
    [1.5, 319],
    [2.65, 534],
    [5.1, 534],
    [6.05, 255],
    [9, 255],
    [9.75, 319],
    [10.15, 319],
    [11.25, 339],
    [13.8, 339],
    [15.2, 409],
    [17, 409],
    [18, 471],
    [19.9, 471],
    [21.35, 319],
  ]);
  const scene =
    t < 1.45 || t >= 21.1
      ? "trace"
      : t < 5
        ? "compose"
        : t < 9
          ? "chat"
          : t < 12.7
            ? "model"
            : t < 13.8
              ? "trace"
              : "result";
  const h = move(t, [
    [0, 230],
    [1.5, 230],
    [2.65, 190],
    [5.1, 190],
    [6.05, 264],
    [9, 264],
    [10, 285],
    [19.9, 285],
    [21.35, 230],
  ]);
  const type = interpolate(t, [2.7, 4.45], [0, 1], clamp);
  const cx = move(t, [
    [0, 410],
    [1.38, 688],
    [2.35, 584],
    [4.25, 550],
    [4.92, 591],
    [5.15, 591],
    [6, 516],
    [7, 448],
    [8.8, 317],
    [9.05, 317],
    [10.15, 321],
    [11.25, 232],
    [12.6, 146],
    [13.8, 168],
  ]);
  const cy = move(t, [
    [0, 370],
    [1.38, 30],
    [2.35, 570],
    [4.25, 553],
    [4.92, 581],
    [5.15, 581],
    [6, 313],
    [7, 325],
    [8.8, 292],
    [9.05, 292],
    [10.15, 328],
    [11.25, 311],
    [12.6, 357],
    [13.8, 364],
  ]);
  const highlight = move(t, [
    [0, 0],
    [17.65, 0],
    [18.2, 1],
    [19.85, 1],
    [20.1, 0],
  ]);
  const heading = move(t, [
    [0, 1],
    [8.7, 1],
    [9, 0],
    [9.4, 1],
    [14.2, 1],
    [14.5, 0],
    [14.9, 1],
    [20.8, 1],
    [21.4, 0],
    [21.95, 1],
  ]);
  return (
    <AbsoluteFill style={{ background: "#151619" }}>
      <div
        style={{
          width: 360,
          height: 450,
          position: "relative",
          transformOrigin: "0 0",
          transform: "scale(2.4)",
          background:
            "radial-gradient(ellipse at 25% 50%, #223752, transparent 74%),#141518",
          color: "#f8f8fa",
          fontFamily: "Arial,sans-serif",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "radial-gradient(#ffffff1a .7px,transparent .9px) 0 0/12px 12px",
            maskImage:
              "linear-gradient(transparent,black 26%,black 82%,transparent)",
          }}
        />
        <div
          style={{
            position: "absolute",
            top: 29,
            left: 18,
            opacity: heading,
            transform: "translateY(" + (1 - heading) * 5 + "px)",
          }}
        >
          <div
            style={{
              font: "bold 11px monospace",
              letterSpacing: 1.5,
              color: "#99caff",
              textTransform: "uppercase",
            }}
          >
            0{chapter + 1}
            {"\u3000"}/{"\u3000"}
            {label}
          </div>
          <div
            style={{
              fontSize: 27,
              fontWeight: 600,
              letterSpacing: -0.9,
              marginTop: 8,
            }}
          >
            {title}
          </div>
        </div>
        <div
          style={{
            position: "absolute",
            left: 12,
            top: 247 - h / 2,
            width: 336,
            height: h,
            overflow: "hidden",
            borderRadius: 9,
            background: "#1b1b1b",
            boxShadow: "0 0 0 1px #ffffff30,0 12px 32px #0006",
          }}
        >
          <div
            style={{
              position: "absolute",
              left: 168 - x * zoom,
              top: h / 2 - y * zoom,
              width: 928,
              height: 639,
              transformOrigin: "0 0",
              transform: "scale(" + zoom + ")",
            }}
          >
            <Img
              src={staticFile(scene + ".png")}
              style={{ width: 928, height: 639 }}
            />
            {scene === "result" && t >= 20 && (
              <Img
                src={staticFile("trace.png")}
                style={{
                  position: "absolute",
                  left: 0,
                  top: 0,
                  width: 928,
                  height: 639,
                  opacity: move(t, [
                    [20.15, 0],
                    [20.9, 1],
                  ]),
                }}
              />
            )}
            {scene === "compose" && (
              <div
                style={{
                  position: "absolute",
                  left: 328 + Math.round(210 * type),
                  top: 522,
                  width: 215 - Math.round(210 * type),
                  height: 25,
                  background: "#2b2b2b",
                  borderLeft: "1px solid #fcfcfc",
                }}
              />
            )}
            {scene === "chat" && (
              <div
                style={{
                  position: "absolute",
                  left: 300,
                  top: 196,
                  width: 325,
                  height: 119,
                  background: "#242424",
                  opacity: move(t, [
                    [5, 1],
                    [6.2, 1],
                    [6.55, 0],
                  ]),
                }}
              />
            )}
            <div
              style={{
                position: "absolute",
                left: 608,
                top: 467,
                width: 302,
                height: 77,
                opacity: highlight,
                borderRadius: 6,
                background: "#29ed9912",
                boxShadow: "0 0 0 1px #5affe890,0 0 0 1100px #10111485",
              }}
            />
          </div>
          <Pointer
            t={t}
            x={168 + (cx - x) * zoom}
            y={h / 2 + (cy - y) * zoom}
          />
        </div>
        <div
          style={{
            position: "absolute",
            left: 18,
            right: 18,
            bottom: 27,
            display: "flex",
            gap: 5,
          }}
        >
          {chapters.map(([name, , start, end]) => (
            <div
              key={name}
              style={{
                flex: 1,
                background: "#ffffff22",
                height: 2,
                borderRadius: 2,
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  height: "100%",
                  background: "#8fc6ff",
                  width:
                    100 * interpolate(t, [start, end], [0, 1], clamp) + "%",
                  opacity: move(t, [
                    [0, 1],
                    [21, 1],
                    [21.95, 0],
                  ]),
                }}
              />
            </div>
          ))}
        </div>
      </div>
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
