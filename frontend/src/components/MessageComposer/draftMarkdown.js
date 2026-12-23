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
  function clear() {
    win.cancelAnimationFrame(frame);
    for (const [name, range] of active) {
      const highlight = registry.get(name);
      highlight?.delete(range);
      if (highlight?.size === 0) registry.delete(name);
    }
    active.length = 0;
  }
  function draw(text) {
    const spans = [];
    visit(parser.parse(text), (node) => {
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
        /[\x60~*_#:@[]|www\.|^(?: {4}|\t)/im.test(text)
      )
        frame = win.requestAnimationFrame(() => draw(text));
    },
  };
}
