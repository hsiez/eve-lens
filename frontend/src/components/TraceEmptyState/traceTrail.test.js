import { expect, test, vi } from "vitest";
import { createTrail, geometry } from "./traceTrail";

function grid() {
  const gap = { left: 25, right: 45, top: 15, bottom: 25 };
  let seed = 35;
  const random = () =>
    (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
  return createTrail(
    { columns: 80, rows: 40, left: 0, top: 0, pitch: 12, gap },
    vi.fn(),
    random,
  );
}

test("a slow crossing keeps a continuous perimeter after the entry has started fading", () => {
  const trail = grid();
  trail.point(35 * 12, 20 * 12, 0);
  expect(trail.advance(80)).toHaveLength(0);
  trail.point(25 * 12, 20 * 12, 100);
  for (let i = 1; i < 20; i++) {
    const t = 100 + i * 40;
    trail.point((25 + i) * 12, 20 * 12, t);
    trail.advance(t);
  }
  trail.point(45 * 12, 20 * 12, 900);
  const cells = trail.advance(1100);
  expect(cells.every((n) => !trail.blocked(n.x, n.y))).toBe(true);
  const exit = cells.find((n) => n.x === 45 && n.y === 20);
  const connected = new Set([exit]);
  for (const cell of connected)
    for (const neighbor of geometry(cell)) connected.add(neighbor);
  expect([...connected]).toContainEqual(
    expect.objectContaining({ x: 25, y: 20 }),
  );
  expect(trail.advance(2000)).toHaveLength(0);
});

test("a fast swipe produces more side branches over the same distance", () => {
  function branches(interval) {
    const trail = grid();
    const branchCells = new Set();
    for (let i = 0; i < 60; i++) {
      trail.point(60 + i * 12, 60, i * interval);
      for (const cell of trail.advance(i * interval)) {
        if (!cell.main) branchCells.add(cell.y * 80 + cell.x);
      }
    }
    return branchCells.size;
  }
  expect(branches(5)).toBeGreaterThan(branches(60));
});

test("fading a diagonal does not convert straight segments into nodes", () => {
  const trail = grid();
  trail.point(12, 12, 0);
  trail.point(240, 300, 30);
  const lines = trail.advance(220).filter((n) => n.main && !n.isNode);
  expect(lines.length).toBeGreaterThan(10);
  for (let t = 280; t < 410; t += 10) trail.advance(t);
  const fading = trail.advance(500);
  for (const { x, y } of lines)
    expect(fading.find((n) => n.x === x && n.y === y).isNode).toBe(false);
});

test("a sparse swipe stays within one cell of the sampled line and turns immediately", () => {
  const trail = grid();
  trail.point(0, 0, 0);
  trail.point(48 * 12, 12 * 12, 40);
  const path = trail.advance(40).filter((cell) => cell.main);
  expect(path).toHaveLength(61);
  for (const { x, y } of path)
    expect(Math.abs(x - 4 * y)).toBeLessThanOrEqual(Math.hypot(1, 4));
  trail.point(48 * 12, 13 * 12, 50);
  expect(trail.advance(50)).toContainEqual(
    expect.objectContaining({ main: true, x: 48, y: 13 }),
  );
});

test("a diagonal mixes lines and spaced nodes without a random initial branch", () => {
  const trail = grid();
  trail.point(0, 0, 0);
  expect(trail.advance(10)).toHaveLength(1);
  for (let i = 1; i <= 20; i++) trail.point(i * 12, i * 12, i * 6);
  const path = trail.advance(220).filter((cell) => cell.main);
  const boxes = path.filter((cell) => cell.isNode);
  expect(boxes.length).toBeGreaterThan(2);
  expect(boxes.length).toBeLessThan(path.length / 3);
  expect(trail.advance(1121)).toHaveLength(0);
});

test("small movements along a grid boundary do not switch rows repeatedly", () => {
  const trail = grid();
  trail.point(0, 0, 0);
  for (let i = 1; i <= 12; i++) trail.point(i * 12, i % 2 ? 5 : 7, i * 10);
  expect(
    trail
      .advance(200)
      .filter((cell) => cell.main)
      .every((cell) => cell.y === 0),
  ).toBe(true);
});

test("retracing a fading cell draws just one shape at that grid position", () => {
  const trail = grid();
  trail.point(12, 12, 0);
  trail.advance(350);
  trail.point(12, 12, 400);
  const atOrigin = (t) =>
    trail.advance(t).filter((n) => n.x === 1 && n.y === 1);
  expect(atOrigin(480)).toHaveLength(1);
  expect(atOrigin(575)[0].level).toBe(1);
  expect(atOrigin(1400)).toHaveLength(0);
});

test("a long crossing keeps the whole route through its fade with reduced branching", () => {
  const trail = grid();
  for (const [index, x] of [1, 78, 1, 78, 1].entries()) {
    trail.point(x * 12, (1 + index * 3) * 12, index * 25, 0.25);
  }
  trail.point(12, 12, 125, 0.25);
  const positions = (t) =>
    new Set(
      trail
        .advance(t)
        .filter((n) => n.main)
        .map((n) => n.y * 80 + n.x),
    );
  const route = positions(200);
  expect(route.size).toBeGreaterThan(300);
  expect(positions(650)).toEqual(route);
  expect(positions(1200).size).toBe(0);
});

test("closing a loop beyond the connection search budget does not create a cycle", () => {
  const trail = grid();
  for (const [i, [x, y]] of [
    [1, 1],
    [78, 1],
    [78, 10],
    [1, 10],
    [1, 1],
  ].entries())
    trail.point(x * 12, y * 12, i * 20, 0);
  const cells = trail.advance(180);
  const edges = cells.reduce((count, n) => count + n.links.size, 0) / 2;
  expect(cells.length).toBeGreaterThan(128);
  expect(edges).toBe(cells.length - 1);
});
