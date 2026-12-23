import { codeRanges, listMarker } from "./draftMarkdown";

function nextBullet(bullet) {
  if (bullet.length === 1) return bullet;
  const digits = bullet.slice(0, -1);
  return (
    String(Number(digits) + 1).padStart(digits.length, "0") + bullet.at(-1)
  );
}

export function listEdit({ text, start, end }, action) {
  if (start !== end || !text) return;
  const from = start ? text.lastIndexOf("\n", start - 1) + 1 : 0;
  const newline = text.indexOf("\n", start);
  const to = newline < 0 ? text.length : newline;
  const line = text.slice(from, to);
  const marker = listMarker(line);
  if (!marker) return;
  const { prefix, indent, bullet, task } = marker;
  const numbered = bullet.length > 1;
  if (action === "numberedEnter" && !numbered) return;
  const content = from + prefix.length;
  if (action === "Backspace" && start !== content) return;
  if (
    codeRanges(text).some(
      (range) =>
        range.start.offset <= from + indent.length &&
        from + indent.length < range.end.offset,
    )
  )
    return;
  function edit(left, right, value, caret = left + value.length) {
    return {
      text: text.slice(0, left) + value + text.slice(right),
      start: caret,
      end: caret,
    };
  }
  const previous = from
    ? listMarker(text.slice(text.lastIndexOf("\n", from - 2) + 1, from - 1))
    : null;
  if (action === "Enter" || action === "numberedEnter") {
    if (start < content) {
      if (action === "numberedEnter") return edit(from, from, "\n");
      return;
    }
    if (
      !line.slice(prefix.length).trim() &&
      (!numbered || previous?.bullet.length > 1)
    )
      return edit(from, to, "");
    return edit(
      start,
      start,
      "\n" + indent + nextBullet(bullet) + " " + (task ? "[ ] " : ""),
    );
  }
  if (action === "Backspace") return edit(from, content, "");
  const step = (previous?.bullet ?? bullet).length + 1;
  if (action === "Tab") {
    const target = (previous?.indent.length ?? 0) + step;
    if (indent.length >= target) return;
    const spaces = Math.min(step, target - indent.length);
    return edit(from, from, " ".repeat(spaces), start + spaces);
  }
  if (action === "outdent" && indent.length) {
    const count = indent.endsWith("\t") ? 1 : Math.min(indent.length, step);
    return edit(from, from + count, "", Math.max(from, start - count));
  }
}
