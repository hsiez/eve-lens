import { createTrail, geometry } from "./traceTrail";
export function mountGrid(canvas, message) {
  if (!window.ResizeObserver || !window.matchMedia) return;
  const context = canvas.getContext("2d");
  if (!context) return;
  const stage = canvas.parentElement;
  const paper = document.createElement("canvas");
  const background = paper.getContext("2d");
  if (!background) return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  let raf, trail, left, top, dpr, pitch, ink, dot;
  function wake() {
    if (!raf) raf = requestAnimationFrame(frame);
  }
  function resize() {
    cancelAnimationFrame(raf);
    raf = null;
    trail = null;
    const width = canvas.clientWidth,
      height = canvas.clientHeight;
    if (!width || !height) return;
    const style = getComputedStyle(canvas);
    pitch = parseFloat(style.columnGap);
    if (!pitch) return;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    const columns = Math.floor(width / pitch),
      rows = Math.floor(height / pitch);
    left = (width - (columns - 1) * pitch) / 2;
    top = (height - (rows - 1) * pitch) / 2;
    canvas.width = paper.width = Math.round(width * dpr);
    canvas.height = paper.height = Math.round(height * dpr);
    if (
      width < message.offsetWidth + pitch * 4 ||
      height < message.offsetHeight + pitch * 4
    )
      return;
    background.setTransform(dpr, 0, 0, dpr, 0, 0);
    background.fillStyle = dot = style.borderTopColor;
    ink = style.color;
    const mx = message.offsetWidth / 2,
      my = message.offsetHeight / 2;
    const edgeX = Math.max(
      0,
      Math.floor((width / 2 - mx - left - Math.min(36, width * 0.07)) / pitch),
    );
    const edgeY = Math.max(0, Math.floor((height / 2 - my - top - 28) / pitch));
    const gap = {
      left: edgeX,
      right: columns - 1 - edgeX,
      top: edgeY,
      bottom: rows - 1 - edgeY,
    };
    trail = createTrail({ columns, rows, left, top, pitch, gap }, wake);
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < columns; x++) {
        if (trail.blocked(x, y)) continue;
        background.beginPath();
        background.arc(left + x * pitch, top + y * pitch, 1.25, 0, Math.PI * 2);
        background.fill();
      }
    draw([]);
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

  function draw(visible) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.globalCompositeOperation = "copy";
    context.drawImage(paper, 0, 0);
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.globalCompositeOperation = "destination-out";
    context.fillStyle = ink;
    for (const n of visible) {
      if (n.level <= 0) continue;
      context.globalAlpha = n.level / (n.peak || n.level);
      context.fillRect(left + n.x * pitch - 2, top + n.y * pitch - 2, 4, 4);
    }
    context.globalCompositeOperation = "source-over";
    context.lineCap = "round";
    for (const n of visible) {
      if (n.level <= 0) continue;
      const x = left + n.x * pitch,
        y = top + n.y * pitch;
      const isNode = n.isNode,
        growth = n.peak ?? n.level;
      const r = 1.25 + (Math.min(4.5, pitch * 0.255) - 1.25) * growth;
      const fade = n.level / growth;
      const color =
        growth === 1
          ? ink
          : "color-mix(in srgb, " +
            dot +
            ", " +
            ink +
            " " +
            growth * 100 +
            "%)";
      context.strokeStyle = color;
      for (const b of geometry(n)) {
        const dx = b.x - n.x,
          dy = b.y - n.y;
        const start = isNode ? (r + 1.3) * growth : 0;
        const end = (pitch * 0.5 + 0.45) * growth;
        context.beginPath();
        context.moveTo(x + dx * start, y + dy * start);
        context.lineTo(x + dx * end, y + dy * end);
        context.lineWidth = 2.5 + ((n.main ? 1.45 : 1.2) - 2.5) * growth;
        context.globalAlpha =
          fade * (1 - growth * (n.main && b.main ? 0.23 : 0.49));
        context.stroke();
      }
      if (isNode) {
        context.fillStyle = color;
        context.globalAlpha = fade * (n.main ? 1 : 1 - 0.22 * growth);
        box(x, y, r, growth);
      }
    }
    context.globalAlpha = 1;
  }
  function frame(t) {
    raf = null;
    const visible = trail.advance(t);
    draw(visible);
    if (visible.length) wake();
  }
  function point(e) {
    if (!trail || reduced.matches || !e.isPrimary) return;
    const rect = canvas.getBoundingClientRect();
    const samples = e.getCoalescedEvents?.();
    for (const sample of samples?.length ? samples : [e])
      trail.point(
        sample.clientX - rect.left,
        sample.clientY - rect.top,
        sample.timeStamp,
      );
  }
  function leave() {
    trail?.leave();
  }
  function release(e) {
    if (e.pointerType === "touch") leave();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  observer.observe(message);
  const theme = new MutationObserver(resize);
  theme.observe(
    canvas.closest("[data-even-theme]") ?? document.documentElement,
    { attributes: true, attributeFilter: ["data-even-theme"] },
  );
  const controller = new AbortController();
  const options = { signal: controller.signal };
  reduced.addEventListener("change", resize, options);
  stage.addEventListener("pointerdown", point, options);
  stage.addEventListener("pointermove", point, options);
  stage.addEventListener("pointerleave", leave, options);
  stage.addEventListener("pointercancel", leave, options);
  stage.addEventListener("pointerup", release, options);
  return () => {
    controller.abort();
    observer.disconnect();
    theme.disconnect();
    cancelAnimationFrame(raf);
  };
}
