export const geometry = (n) =>
  n.stubs?.size ? [...n.links, ...n.stubs.values()] : n.links;
const life = 1000,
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
    run = 0,
    axis = -1,
    turn = 0,
    branch = 0,
    crossing = null,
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
          if (n === b) break;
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
        join(a, b);
      }
      b.at = Math.min(b.at, at);
      b.seen = at;
      b.main = true;
    }
    return b;
  }
  function sprout(root, dir, at, radius, depth) {
    const [dx, dy] = dirs[dir],
      room = [];
    for (let i = 1; i <= radius; i++) {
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
        next = add(x, y, at + 22 * (i + 1));
      join(prev, next);
      prev = next;
    }
    prev.node = true;
    if (depth && radius - length >= 2 && random() < 0.7) {
      const side = random() < 0.5 ? 1 : 3;
      sprout(prev, (dir + side) % 4, prev.at, radius - length, 0);
      if (random() < breadth * 0.4)
        sprout(prev, (dir + 4 - side) % 4, prev.at, radius - length, 0);
    }
  }

  const degree = (n) => n.links.size + (n.stubs?.size || 0);
  const junction = (n) => n.wasJunction ?? (n === head || degree(n) !== 2);
  const corner = (n) => {
    if (n.wasCorner !== undefined) return n.wasCorner;
    if (degree(n) !== 2) return false;
    const [a, b] = geometry(n);
    return a.x !== b.x && a.y !== b.y;
  };
  const node = (n) => {
    if (junction(n)) return true;
    if (!n.node && !corner(n)) return false;
    for (const other of geometry(n)) {
      if (junction(other)) return false;
      if ((other.node || corner(other)) && other.at < n.at) return false;
    }
    return true;
  };

  function growthAt(n, t) {
    return smooth((t - n.at) / (n.main ? 140 : 160));
  }
  function retire(t) {
    const expired = [];
    for (const n of cells.values()) {
      if (t - n.seen < activeTime) continue;
      expired.push({
        x: n.x,
        y: n.y,
        main: n.main,
        at: n.at,
        seen: n.seen,
        wasJunction: junction(n),
        wasCorner: corner(n),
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
  let pendingTurn = null;
  function move(px, py, t, finish = false, entry = null) {
    pendingTurn = null;
    const x = Math.max(
        0,
        Math.min(columns - 1, Math.round((px - left) / pitch)),
      ),
      y = Math.max(0, Math.min(rows - 1, Math.round((py - top) / pitch)));
    const reach = radius / pitch;
    retire(t);
    if (entry && !head) {
      head = cells.get(key(entry.x, entry.y)) || add(entry.x, entry.y, t, true);
      head.seen = t;
      head.main = true;
      head.node = true;
      axis = -1;
      run = 0;
      turn = pick(4, 6);
      branch = pick(3, 5);
    }
    if (cursor && t > cursor.time) {
      const dt = t - cursor.time;
      const velocity = Math.min(
        3,
        Math.hypot(px - cursor.x, py - cursor.y) / dt,
      );
      speed =
        dt > 140
          ? velocity
          : speed + (velocity - speed) * (1 - Math.exp(-dt / 45));
    } else if (!cursor) speed = 0;
    const slow = 1 - smooth((speed - 0.12) / 1.2);
    const density = 1.35 - 0.96 * slow;
    cursor = { x: px, y: py, time: t };

    const targetX = left + x * pitch,
      targetY = top + y * pitch;
    for (const n of cells.values()) {
      if (
        Math.hypot(left + n.x * pitch - targetX, top + n.y * pitch - targetY) <=
        reach * pitch
      )
        n.seen = t;
    }
    if (!head || !cells.has(key(head.x, head.y))) {
      head = cells.get(key(x, y)) || add(x, y, t, true);
      head.node = true;
      head.main = true;
      head.seen = t;
      axis = -1;
      turn = pick(4, 6);
      branch = pick(3, 5);
      run = 0;
      if (head.links.size === 0) {
        const dir = pick(0, 3);
        sprout(head, dir, t, Math.floor(reach), 1);
      }
      wake();
      return;
    }
    let total = Math.abs(x - head.x) + Math.abs(y - head.y),
      route = null;
    if (!total) {
      wake();
      return;
    }
    for (let i = 0; i < total; i++) {
      const dx = x - head.x,
        dy = y - head.y;
      if (!dx && !dy) break;
      let horizontal = !dy || (!!dx && Math.abs(dx) > Math.abs(dy));
      if (axis >= 0 && dx && dy && run < turn) horizontal = axis % 2 === 0;
      if (
        !route &&
        !finish &&
        axis >= 0 &&
        horizontal !== (axis % 2 === 0) &&
        Math.abs(dx) + Math.abs(dy) <= 3
      ) {
        pendingTurn = { px, py, t };
        break;
      }
      let dir = horizontal ? (dx > 0 ? 0 : 2) : dy > 0 ? 1 : 3;
      if (!route && blocked(head.x + dirs[dir][0], head.y + dirs[dir][1])) {
        route = bypass(x, y, horizontal).reverse();
        total = i + route.length;
      }
      if (route) dir = route.pop();
      const [stepX, stepY] = dirs[dir];
      if (dir !== axis || run >= turn) {
        if (dir !== axis && run < 2 && axis >= 0) head.node = false;
        if (dir === axis && branch > 1) head.node = true;
        run = 0;
        turn = pick(4, 7);
      }
      axis = dir;
      const at = t + (Math.min(56, total * 4) * i) / total;
      head.seen = at;
      head = connect(head, head.x + stepX, head.y + stepY, at, true);
      run++;
      branch--;
      if (branch <= 0 && run >= 2) {
        const side = random() < 0.5 ? 1 : 3;
        if (random() < (0.36 + 0.64 * breadth) * density)
          sprout(head, (dir + side) % 4, at, Math.floor(reach), 1);
        if (random() < breadth * 0.48 * density)
          sprout(head, (dir + 4 - side) % 4, at, Math.floor(reach), 1);
        branch = pick(
          3,
          Math.max(3, Math.round((12 - 9 * breadth) * (0.86 + 0.52 * slow))),
        );
      }
    }
    wake();
  }

  function sample(t) {
    retire(t);
    const visible = [];
    for (const n of fading) {
      const progress = (t - n.seen) / life;
      if (progress >= 1) {
        fading.delete(n);
        continue;
      }
      n.level = n.peak * (1 - smooth((progress - 0.28) / 0.72));
      visible.push(n);
    }
    for (const n of cells.values()) {
      n.isNode = node(n);
      n.level = growthAt(n, t);
      visible.push(n);
    }

    return visible;
  }
  function advance(t) {
    if (pendingTurn && t - pendingTurn.t >= 54) {
      const { px, py, t: stamp } = pendingTurn;
      move(px, py, stamp, true);
    }

    return sample(t);
  }
  function point(x, y, t, finish = false) {
    if (
      blocked(Math.round((x - left) / pitch), Math.round((y - top) / pitch))
    ) {
      pendingTurn = null;
      if (crossing && t - crossing.last > activeTime) crossing = null;
      if (!crossing && head && cursor && t - cursor.time <= activeTime)
        crossing = { x: head.x, y: head.y, last: t };
      if (crossing) crossing.last = t;
      return;
    }

    if (pendingTurn && t - pendingTurn.t >= 54)
      move(pendingTurn.px, pendingTurn.py, pendingTurn.t, true);
    const entry = crossing && t - crossing.last <= activeTime ? crossing : null;
    crossing = null;
    move(x, y, t, !!entry || finish, entry);
  }

  function leave() {
    if (pendingTurn) move(pendingTurn.px, pendingTurn.py, pendingTurn.t, true);
    crossing = null;
    speed = 0;
    head = null;
    cursor = null;
  }
  return { point, leave, advance, blocked };
}
