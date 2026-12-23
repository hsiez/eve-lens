import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import { visit } from "unist-util-visit";

const parser = unified().use(remarkParse).use(remarkGfm);
const styles = new Map([
  ["link", "link"],
  ["linkReference", "link"],
  ["inlineCode", "code"],
  ["code", "code"],
  ["strong", "emphasis"],
  ["emphasis", "emphasis"],
  ["heading", "emphasis"],
  ["delete", "strike"],
]);

export function listMarker(line) {
  const match =
    /^([ \t]*)([-+*]|\d{1,9}[.)])[ \t]+(\[[ xX]\](?:[ \t]+|$))?/.exec(line);
  if (!match || /^\s*(?:[-*]\s*){3,}$/.test(line)) return;
  const [prefix, indent, bullet, task] = match;
  return {
    prefix,
    indent,
    bullet,
    task: Boolean(task),
  };
}

export function codeRanges(text) {
  if (!/[\x60~]|^(?: {4}|\t)/m.test(text)) return [];
  const ranges = [];
  visit(parser.parse(text), ["inlineCode", "code"], ({ position }) => {
    ranges.push(position);
  });
  return ranges;
}

export function draftHighlights(root) {
  const win = root.ownerDocument.defaultView;
  const registry = win.CSS?.highlights;
  if (!registry || !win.Highlight || !win.StaticRange) return;
  const active = [];
  let frame;
  let hanging = "";
  function clear() {
    win.cancelAnimationFrame(frame);
    for (const [name, range] of active) {
      const highlight = registry.get(name);
      highlight?.delete(range);
      if (highlight?.size === 0) registry.delete(name);
    }
    active.length = 0;
  }
  function setIndent(marker) {
    if (hanging === marker) return;
    hanging = "";
    root.style.removeProperty("--list-indent");
    if (!marker) return;
    const range = root.ownerDocument.createRange();
    range.setStart(root, 0);
    let remaining = marker.length;
    for (const child of root.childNodes) {
      if (child.nodeType === Node.TEXT_NODE && child.length >= remaining) {
        range.setEnd(child, remaining);
        break;
      }
      remaining -= child.dataset?.reference?.length ?? child.textContent.length;
    }
    const width = range.getBoundingClientRect().width;
    if (width) {
      root.style.setProperty("--list-indent", width + "px");
      hanging = marker;
    }
  }
  function draw(text) {
    const spans = [];
    visit(parser.parse(text), (node) => {
      if (node.type === "listItem") {
        const start = node.position.start.offset;
        const marker = listMarker(
          text.slice(start, node.position.end.offset).split("\n", 1)[0],
        );
        if (marker)
          spans.push({
            style: "marker",
            start,
            end: start + marker.prefix.length,
          });
      }
      const style = styles.get(node.type);
      if (
        !style ||
        (node.type === "link" && !/^(https?:|mailto:)/i.test(node.url))
      )
        return;
      spans.push({
        style,
        start: node.position.start.offset,
        end: node.position.end.offset,
      });
    });
    const first = spans[0];
    const marker =
      first?.style === "marker" &&
      /^[ \t]*$/.test(text.slice(0, first.start)) &&
      text.split("\n").every((line) => !line.trim() || listMarker(line))
        ? text.slice(0, first.end)
        : "";
    setIndent(marker);
    if (!spans.length) return;
    let offset = 0;
    for (const child of root.childNodes) {
      if (child.nodeType !== Node.TEXT_NODE) {
        offset += child.dataset?.reference?.length ?? 0;
        continue;
      }
      const limit = offset + child.length;
      for (const { style, start, end } of spans) {
        if (start >= limit) break;
        if (end <= offset) continue;
        const range = new win.StaticRange({
          startContainer: child,
          endContainer: child,
          startOffset: Math.max(0, start - offset),
          endOffset: Math.min(child.length, end - offset),
        });
        const name = "eve-lens-draft-" + style;
        if (!registry.has(name)) registry.set(name, new win.Highlight());
        registry.get(name).add(range);
        active.push([name, range]);
      }
      offset = limit;
    }
  }
  return {
    clear,
    update(text) {
      clear();
      if (
        text.length <= 16384 &&
        /[\x60~*_#:@[]|www\.|^[ \t]*(?:[-+]|\d+[.)])\s|^(?: {4}|\t)/im.test(
          text,
        )
      )
        frame = win.requestAnimationFrame(() => draw(text));
      else setIndent("");
    },
  };
}
