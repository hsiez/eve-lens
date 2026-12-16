import { geometry } from "./traceTrail";
export function createRenderer(context) {
  const canvas = context.canvas;
  let columns, rows, left, top, pitch, blocked, dot, ink;
  const shapes = new Map(),
    active = new Set(),
    palette = [];

  function clear() {
    shapes.clear();
    active.clear();
  }
  function configure(layout, isBlocked, style) {
    ({ columns, rows, left, top, pitch } = layout);
    blocked = isBlocked;
    context.lineJoin = "round";
    context.lineCap = "round";
    recolor(style);
  }
  function recolor(style) {
    if (dot !== style.borderTopColor || ink !== style.color) {
      dot = style.borderTopColor;
      ink = style.color;
      for (let i = 0; i <= 100; i++) {
        context.fillStyle =
          "color-mix(in srgb, " + dot + ", " + ink + " " + i + "%)";
        palette[i] = context.fillStyle;
      }
    }

    drawIdle();
  }
  function drawIdle() {
    clear();
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = dot;
    context.beginPath();
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < columns; x++) {
        if (!blocked(x, y)) addDot(left + x * pitch, top + y * pitch);
      }
    context.fill();
  }
  function addDot(x, y) {
    context.moveTo(x + 1.25, y);
    context.arc(x, y, 1.25, 0, 2 * Math.PI);
  }
  function box(x, y, r, progress) {
    const k = r * (0.552285 + 0.347715 * progress);
    context.beginPath();
    context.moveTo(x, y - r);
    context.bezierCurveTo(x + k, y - r, x + r, y - k, x + r, y);
    context.bezierCurveTo(x + r, y + k, x + k, y + r, x, y + r);
    context.bezierCurveTo(x - k, y + r, x - r, y + k, x - r, y);
    context.bezierCurveTo(x - r, y - k, x - k, y - r, x, y - r);
    context.fill();
  }

  function draw(visible, now) {
    active.clear();
    for (const n of visible) if (n.level > 0) active.add(n.y * columns + n.x);
    const margin = pitch / 2 + 1.5;
    context.beginPath();
    context.fillStyle = dot;
    for (const [id, { x, y }] of shapes) {
      context.clearRect(x - margin, y - margin, margin * 2, margin * 2);
      if (!active.has(id)) {
        shapes.delete(id);
        addDot(x, y);
      }
    }
    context.fill();
    for (const n of visible) {
      if (n.level > 0 && !shapes.has(n.y * columns + n.x))
        context.clearRect(left + n.x * pitch - 2, top + n.y * pitch - 2, 4, 4);
    }
    const full = [new Path2D(), new Path2D()];
    for (const n of visible) {
      if (n.level <= 0) continue;
      const id = n.y * columns + n.x;
      const x = left + n.x * pitch,
        y = top + n.y * pitch;
      const previous = shapes.get(id);
      const target = n.isNode ? 1 : 0;
      const blend = previous
        ? 1 - Math.exp(-Math.max(0, now - previous.time) / 32)
        : 1;
      let weight = previous
        ? previous.weight + (target - previous.weight) * blend
        : target;
      if (Math.abs(weight - target) < 0.025) weight = target;
      if (previous) {
        previous.weight = weight;
        previous.time = now;
      } else shapes.set(id, { x, y, weight, time: now });
      const growth = n.peak ?? n.level;
      const pulse = Math.sin(growth * Math.PI);
      const progress = n.level;
      const fraction = progress / growth;
      const stretch = growth ** 1.5 * (1 - (1 - fraction) ** 3);
      const width =
        2.5 + ((n.main ? 1.45 : 1.2) - 2.5) * stretch + 1.25 * pulse * fraction;
      const radius =
        1.25 +
        (Math.min(4.5, pitch * 0.255) - 1.25) * progress +
        0.55 * pulse * fraction;
      const color = palette[Math.round(progress * 100)];
      const arms = geometry(n);
      const length = pitch * 0.5 * stretch;
      const solid = progress === 1;
      const path = solid ? full[n.main ? 1 : 0] : context;
      const nodeRadius = width / 2 + (radius - width / 2) * weight;
      if (weight > 0) {
        context.globalAlpha = n.main ? 1 : 1 - 0.22 * progress;
        context.fillStyle = color;
        box(x, y, nodeRadius, progress * weight);
      }
      if (!solid) context.beginPath();
      if (weight === 0 && (arms.size ?? arms.length) === 2) {
        const [first, second] = arms;
        path.moveTo(x + (first.x - n.x) * length, y + (first.y - n.y) * length);
        path.lineTo(x, y);
        path.lineTo(
          x + (second.x - n.x) * length,
          y + (second.y - n.y) * length,
        );
      } else {
        const start = (radius + 1.3 * progress) * weight;
        if (length > start)
          for (const b of arms) {
            path.moveTo(x + (b.x - n.x) * start, y + (b.y - n.y) * start);
            path.lineTo(x + (b.x - n.x) * length, y + (b.y - n.y) * length);
          }
      }
      if (!solid) {
        context.globalAlpha = 1 - progress * (n.main ? 0.23 : 0.49);
        context.lineWidth = width;
        context.strokeStyle = color;
        context.stroke();
      }
    }
    context.strokeStyle = ink;
    for (const [index, path] of full.entries()) {
      context.lineWidth = index ? 1.45 : 1.2;
      context.globalAlpha = index ? 0.77 : 0.51;
      context.stroke(path);
    }
    context.globalAlpha = 1;
  }

  return { configure, clear, recolor, drawIdle, draw };
}
