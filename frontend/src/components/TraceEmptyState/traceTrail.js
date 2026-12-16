export const geometry = (n) =>
  n.stubs?.size ? [...n.links, ...n.stubs.values()] : n.links;
const searchBudget = 128,
  life = 1000,
  activeTime = life * 0.28,
  radius = 120,
  breadth = 0.05;
const clamp = (x) => Math.max(0, Math.min(1, x)),
  smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x)),
  dirs = [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ];

export function createTrail(
  { columns, rows, left, top, pitch, gap },
  wake,
  random = Math.random,
) {
  let head,
    cursor,
    heading,
    run = 0,
    axis = -1,
    untilNode = 0,
    branch = 0,
    crossing = null,
    nextRetirement = Infinity,
    speed = 0;
  const pick = (a, b) => a + Math.floor(random() * (b - a + 1));
  const fading = new Set(),
    cells = new Map(),
    key = (x, y) => x + y * columns,
    inside = (x, y) => x >= 0 && x < columns && y >= 0 && y < rows;
  function blocked(x, y) {
    return x > gap.left && x < gap.right && y > gap.top && y < gap.bottom;
  }
  function nearest(a, b, start, end) {
    return start + end <= a + b ? a : b;
  }
  function bypass(x, y, horizontal) {
    const path = [];
    let u = head.x,
      v = head.y;
    function line(a, b) {
      while (u !== a) {
        path.push(u < a ? 0 : 2);
        u += Math.sign(a - u);
      }
      while (v !== b) {
        path.push(v < b ? 1 : 3);
        v += Math.sign(b - v);
      }
    }
    if (horizontal) {
      line(u, nearest(gap.top, gap.bottom, v, y));
      line(x, v);
    } else {
      line(nearest(gap.left, gap.right, u, x), v);
      line(u, y);
    }
    line(x, y);
    return path;
  }
  function add(x, y, at, main = false) {
    const cell = {
      x,
      y,
      at,
      seen: cursor.time,
      main,
      links: new Set(),
      node: false,
    };
    nextRetirement = Math.min(nextRetirement, cell.seen + activeTime);
    cells.set(key(x, y), cell);
    return cell;
  }
  function join(a, b) {
    a.stubs?.delete(key(b.x, b.y));
    b.stubs?.delete(key(a.x, a.y));
    a.links.add(b);
    b.links.add(a);
  }
  function remove(a) {
    for (const b of a.links) b.links.delete(a);
    cells.delete(key(a.x, a.y));
  }
  function connect(a, x, y, at, main) {
    let b = cells.get(key(x, y));
    if (!b) {
      b = add(x, y, at, main);
      join(a, b);
    } else {
      if (!a.links.has(b)) {
        const queue = [a],
          parent = new Map([[a, null]]);
        for (const n of queue) {
          if (parent.has(b) || queue.length >= searchBudget) break;
          for (const v of n.links)
            if (!parent.has(v)) {
              parent.set(v, n);
              queue.push(v);
            }
        }
        if (parent.has(b)) {
          let from = parent.get(b),
            to = b,
            old = Infinity;
          for (let n = b; parent.get(n); n = parent.get(n)) {
            const other = parent.get(n),
              score =
                Math.max(n.seen, other.seen) + (n.main && other.main ? 100 : 0);
            if (score < old) {
              old = score;
              from = n;
              to = other;
            }
          }
          from.links.delete(to);
          to.links.delete(from);
        }
        if (parent.has(b) || queue.length < searchBudget || !b.links.size)
          join(a, b);
      }
      b.at = Math.min(b.at, at);
      b.seen = at;
      b.main = true;
    }
    return b;
  }
  function sprout(root, dir, at, limit, forward) {
    const [dx, dy] = dirs[dir],
      room = [];
    for (let i = 1; i <= limit; i++) {
      const x = root.x + i * dx,
        y = root.y + i * dy;
      if (!inside(x, y) || blocked(x, y) || cells.has(key(x, y))) break;
      if (
        dirs.some(
          ([a, b]) =>
            inside(x + a, y + b) &&
            cells.has(key(x + a, y + b)) &&
            cells.get(key(x + a, y + b)) !== root,
        )
      )
        break;
      room.push([x, y]);
    }
    if (room.length < 2) return;
    const length = pick(2, room.length);
    let prev = root;
    root.node = true;
    for (let i = 0; i < length; i++) {
      const [x, y] = room[i],
        next = add(x, y, at + 12 * (i + 1));
      join(prev, next);
      prev = next;
    }
    prev.node = true;
    if (forward !== undefined && random() < 0.7)
      sprout(
        prev,
        forward,
        prev.at,
        Math.min(4, Math.floor(radius / pitch) - length),
      );
  }

  const degree = (n) => n.links.size + (n.stubs?.size || 0);
  const junction = (n) => n.wasJunction ?? (n === head || degree(n) !== 2);
  const node = (n) => {
    if (junction(n)) return true;
    if (!n.node) return false;
    for (const other of geometry(n)) {
      if (junction(other) || (other.node && other.at < n.at)) return false;
    }
    return true;
  };

  function growthAt(n, t) {
    return smooth((t - n.at) / (n.main ? 175 : 195));
  }
  function retire(t) {
    if (t < nextRetirement) return;
    nextRetirement = Infinity;
    const expired = [];
    for (const n of cells.values()) {
      if (t - n.seen < activeTime) {
        nextRetirement = Math.min(nextRetirement, n.seen + activeTime);
        continue;
      }
      expired.push({
        x: n.x,
        y: n.y,
        main: n.main,
        at: n.at,
        seen: n.seen,
        wasJunction: junction(n),
        node: n.node,
        isNode: node(n),
        peak: growthAt(n, t),
        links: Array.from(geometry(n), (b) => ({
          x: b.x,
          y: b.y,
          main: b.main,
        })),
      });
    }
    for (const snapshot of expired) {
      const n = cells.get(key(snapshot.x, snapshot.y));
      for (const b of n.links) {
        if (!b.stubs) b.stubs = new Map();
        b.stubs.set(key(n.x, n.y), snapshot);
      }
      if (n === head) head = null;
      remove(n);
      if (t - snapshot.seen < life) fading.add(snapshot);
    }
  }
  function snap(value, current, count) {
    if (Math.abs(value - current) < 0.62) return current;
    return Math.max(0, Math.min(count - 1, Math.round(value)));
  }
  function move(px, py, t, entry, branchScale) {
    retire(t);
    if (entry && !head) {
      head = cells.get(key(entry.x, entry.y)) || add(entry.x, entry.y, t, true);
      head.seen = t;
      head.main = true;
      head.node = true;
      axis = -1;
      run = 0;
      untilNode = pick(3, 6);
      branch = pick(3, 5);
    }
    const x = snap((px - left) / pitch, head?.x, columns);
    const y = snap((py - top) / pitch, head?.y, rows);
    if (blocked(x, y)) return;
    const dt = cursor ? t - cursor.time : Infinity;
    if (dt > 140 || entry) {
      speed = 0;
      heading = null;
    }
    let steady = false;
    if (cursor && head && !entry) {
      const dx = px - cursor.x,
        dy = py - cursor.y;
      const distance = Math.hypot(dx, dy);
      if (!distance) return;
      const velocity = Math.min(3, distance / Math.max(1, dt));
      speed += (velocity - speed) * (1 - Math.exp(-dt / 45));
      const direction = { x: dx / distance, y: dy / distance };
      steady =
        !heading ||
        direction.x * heading.x + direction.y * heading.y >= Math.SQRT1_2;
      heading = direction;
    }
    const slow = 1 - smooth((speed - 0.12) / 1.2);
    const density = (1.35 - 0.96 * slow) * branchScale;
    cursor = { x: px, y: py, time: t };

    if (!head || !cells.has(key(head.x, head.y))) {
      head = cells.get(key(x, y)) || add(x, y, t, true);
      head.node = true;
      head.main = true;
      head.seen = t;
      axis = -1;
      untilNode = pick(3, 6);
      branch = pick(3, 5);
      run = 0;
      wake();
      return;
    }
    const startX = head.x,
      startY = head.y;
    const width = Math.abs(x - startX),
      height = Math.abs(y - startY);
    const length = Math.hypot(width, height);
    let total = width + height,
      route = null;
    for (let i = 0; i < total; i++) {
      const dx = x - head.x,
        dy = y - head.y;
      const offset =
        Math.abs(head.x - startX) * height - Math.abs(head.y - startY) * width;
      const errorX = Math.abs(offset + height);
      const errorY = Math.abs(offset - width);
      const keepAxis =
        axis >= 0 && (axis % 2 === 0 ? errorX : errorY) <= length;
      const horizontal =
        !dy || (!!dx && (keepAxis ? axis % 2 === 0 : errorX < errorY));
      let dir = horizontal ? (dx > 0 ? 0 : 2) : dy > 0 ? 1 : 3;
      if (!route && blocked(head.x + dirs[dir][0], head.y + dirs[dir][1])) {
        route = bypass(x, y, horizontal).reverse();
        total = i + route.length;
      }
      if (route) dir = route.pop();
      const [stepX, stepY] = dirs[dir];
      if (dir !== axis) run = 0;
      untilNode--;
      if (!untilNode) {
        head.node = true;
        untilNode = pick(3, 6);
      }
      axis = dir;
      const at = t - Math.min(36, dt) * (1 - (i + 1) / total);
      nextRetirement = Math.min(nextRetirement, at + activeTime);
      head.seen = at;
      head = connect(head, head.x + stepX, head.y + stepY, at, true);
      run++;
      branch--;
      if (branch <= 0 && run >= 2 && !route && steady) {
        const side = (dir + (random() < 0.5 ? 1 : 3)) % 4;
        const [sideX, sideY] = dirs[side];
        const ahead = stepX * heading.x + stepY * heading.y;
        const lateral = sideX * heading.x + sideY * heading.y;
        const reach = Math.min(radius / pitch, 2 + Math.floor(speed));
        if (
          ahead >= Math.SQRT1_2 &&
          lateral >= -0.5 &&
          random() < (0.36 + 0.64 * breadth) * density
        )
          sprout(head, side, at, reach, dir);
        branch = pick(
          3,
          Math.max(3, Math.round((12 - 9 * breadth) * (0.86 + 0.52 * slow))),
        );
      }
    }
    wake();
  }

  const visible = new Map();
  function advance(t) {
    retire(t);
    visible.clear();
    for (const n of fading) {
      const progress = (t - n.seen) / life;
      if (progress >= 1) {
        fading.delete(n);
        continue;
      }
      n.level = n.peak * (1 - smooth((progress - 0.28) / 0.72));
      visible.set(key(n.x, n.y), n);
    }
    for (const n of cells.values()) {
      n.isNode = node(n);
      n.level = growthAt(n, t);
      visible.set(key(n.x, n.y), n);
    }

    return [...visible.values()];
  }
  function point(x, y, t, branchScale = 1) {
    if (
      blocked(Math.round((x - left) / pitch), Math.round((y - top) / pitch))
    ) {
      if (crossing && t - crossing.last > activeTime) crossing = null;
      if (!crossing && head && cursor && t - cursor.time <= activeTime)
        crossing = { x: head.x, y: head.y, last: t };
      if (crossing) crossing.last = t;
      return;
    }

    const entry = crossing && t - crossing.last <= activeTime ? crossing : null;
    crossing = null;
    move(x, y, t, entry, branchScale);
  }

  function leave() {
    heading = null;
    crossing = null;
    speed = 0;
    head = null;
    cursor = null;
  }
  return { point, leave, advance, blocked };
}
