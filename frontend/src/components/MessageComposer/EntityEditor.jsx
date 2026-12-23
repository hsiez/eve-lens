import React, { useLayoutEffect, useRef } from "react";
import { listEdit } from "./listEditing";
import { draftHighlights, codeRanges } from "./draftMarkdown";
import { Entity, entityIcons, splitEntities } from "./entities";

function nodeText(node) {
  if (node.nodeName === "BR") return node.nextSibling ? "\n" : "";
  return node.dataset?.reference ?? node.textContent;
}

function offsets(root, fallback) {
  const selection = root.ownerDocument.getSelection();
  if (
    !selection.rangeCount ||
    !root.contains(selection.anchorNode) ||
    !root.contains(selection.focusNode)
  )
    return fallback;
  const range = selection.getRangeAt(0);
  function offset(node, index) {
    let length = 0;
    for (const [position, child] of root.childNodes.entries()) {
      if (node === root && index === position) break;
      if (child === node) return length + index;
      length += nodeText(child).length;
    }
    return length;
  }
  const start = offset(range.startContainer, range.startOffset);
  const end = range.collapsed
    ? start
    : offset(range.endContainer, range.endOffset);
  return { start, end };
}

function select(root, { start, end }, length) {
  function point(offset) {
    for (const [index, node] of root.childNodes.entries()) {
      if (node.nodeType === Node.TEXT_NODE && offset <= node.length)
        return [node, offset];
      if (!offset) return [root, index];
      offset -= nodeText(node).length;
    }
    return [root, root.childNodes.length];
  }
  const range = document.createRange();
  range.setStart(...point(start));
  range.setEnd(...point(end));
  const selection = root.ownerDocument.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
  if (root.scrollHeight <= root.clientHeight) return;
  if (end === length) {
    root.scrollTop = root.scrollHeight;
    return;
  }
  const edge = range.cloneRange();
  edge.collapse(false);
  const cursor = edge.getBoundingClientRect();
  const field = root.getBoundingClientRect();
  if (cursor.height && (cursor.bottom > field.bottom || cursor.top < field.top))
    root.scrollTop += cursor.top - field.top - field.height / 2;
}

function createEditor(root, templates, onChange) {
  const highlights = draftHighlights(root);
  let text = "";
  let caret = { start: 0, end: 0 };
  let previousType;
  let previousTime = 0;
  let composing = false;
  const undo = [],
    redo = [];
  function snapshot() {
    return { text, ...offsets(root, caret) };
  }
  function render(state, focus, animateAt) {
    text = state.text;
    caret = { start: state.start, end: state.end };
    previousType = undefined;
    const code =
      text.includes("[[") || /^[ \t]*-[ \t]/m.test(text)
        ? codeRanges(text)
        : [];
    const nodes = splitEntities(text, code, true).map((part) => {
      if (typeof part === "string") return part;
      if (part.kind === "bullet") {
        const node = root.ownerDocument.createElement("span");
        node.className = "eve-lens-draft-bullet";
        node.contentEditable = "false";
        node.dataset.reference = "-";
        const glyph = root.ownerDocument.createElement("span");
        glyph.textContent = "•";
        node.append(glyph);
        if (part.index === animateAt) node.dataset.enter = "";
        return node;
      }
      const node = templates
        .querySelector('[data-kind="' + part.kind + '"]')
        .cloneNode(true);
      node.contentEditable = "false";
      node.dataset.reference = "[[" + part.kind + ":" + part.name + "]]";
      node.append(part.name);
      return node;
    });
    if (text.endsWith("\n")) nodes.push(document.createElement("br"));
    root.replaceChildren(...nodes);
    highlights?.update(text);
    if (focus) {
      root.focus();
      select(root, caret, text.length);
    }
  }
  function remember(type, state = snapshot()) {
    const now = performance.now();
    if (
      !type ||
      now - previousTime > 500 ||
      previousType !== type ||
      state.start !== state.end ||
      state.start !== caret.end
    ) {
      undo.push(state);
      if (undo.length > 100) undo.shift();
    }
    redo.length = 0;
    previousType = type;
    previousTime = now;
    return state;
  }
  function restore(backward) {
    const state = (backward ? undo : redo).pop();
    if (!state) return;
    (backward ? redo : undo).push(snapshot());
    render(state, true);
    onChange(text);
  }
  function replace(value, focus = true, animateAt) {
    const { start, end } = remember();
    const after = start + value.length;
    render(
      {
        text: text.slice(0, start) + value + text.slice(end),
        start: after,
        end: after,
      },
      focus,
      animateAt,
    );
    onChange(text);
  }
  function editList(action) {
    const next = listEdit(snapshot(), action);
    if (!next) return false;
    remember();
    render(next, true);
    onChange(text);
    return true;
  }
  function updateDraft() {
    const markers = [];
    text = "";
    for (const child of root.childNodes) {
      if (child.dataset?.reference === "-") markers.push(text.length);
      text += nodeText(child);
    }
    caret = offsets(root, caret);
    onChange(text);
    if (composing) return;
    if (text.endsWith("\n") && root.lastChild?.nodeName !== "BR")
      root.append(root.ownerDocument.createElement("br"));
    if (markers.length || /^[ \t]*-[ \t]/m.test(text)) {
      const expected = splitEntities(text, codeRanges(text), true).filter(
        (part) => part.kind === "bullet",
      );
      if (
        markers.length !== expected.length ||
        expected.some((part, i) => part.index !== markers[i])
      ) {
        render({ text, ...caret }, true);
        return;
      }
    }
    highlights?.update(text);
  }
  function beforeInput(event) {
    if (composing || event.isComposing) return;
    const type = event.inputType;
    if (type === "insertText" && event.data && event.cancelable) {
      const state = snapshot();
      const { start, end } = state;
      if (
        /[\r\n]/.test(event.data) ||
        ((start === 0 || text[start - 1] === "\n") &&
          (text.startsWith("[[", start) || text.startsWith("- ", start)))
      ) {
        event.preventDefault();
        replace(event.data.replace(/\r\n?/g, "\n"));
        return;
      }
      if (
        event.data === " " &&
        start === end &&
        text[start - 1] === "-" &&
        /^[ \t]*-$/.test(
          text.slice(text.lastIndexOf("\n", start - 1) + 1, start),
        )
      ) {
        event.preventDefault();
        replace(" ", true, start - 1);
        return;
      }
      remember(type, state);
      return;
    }
    if (type === "historyUndo" || type === "historyRedo") {
      event.preventDefault();
      restore(type === "historyUndo");
    } else if (type === "insertParagraph" || type === "insertLineBreak") {
      event.preventDefault();
      if (!editList("Enter")) replace("\n");
    } else if (type === "deleteContentBackward" && editList("Backspace")) {
      event.preventDefault();
    } else if (type.startsWith("format") || type === "insertFromDrop") {
      event.preventDefault();
    } else remember(type);
  }
  root.addEventListener("beforeinput", beforeInput);
  return {
    destroy() {
      highlights?.clear();
      root.removeEventListener("beforeinput", beforeInput);
    },
    sync(value) {
      if (value === text) return;
      undo.length = redo.length = 0;
      render(
        { text: value, start: value.length, end: value.length },
        document.activeElement === root,
      );
    },
    input: updateDraft,
    composition(active) {
      if (active && !composing) remember();
      composing = active;
      if (active) highlights?.clear();
      else updateDraft();
    },
    blur() {
      caret = offsets(root, caret);
    },
    shortcut(key) {
      const { start, end } = snapshot();
      if (start !== end) return false;
      if (key === "/") return !text;
      if (!start) return true;
      if (!/\s/.test(text[start - 1])) return false;
      const next = text.slice(0, start) + key + text.slice(start);
      return !codeRanges(next).some(
        (range) => range.start.offset <= start && start < range.end.offset,
      );
    },
    literal(value, focus) {
      if (value) replace(value, focus);
      else if (focus) {
        root.focus();
        select(root, caret, text.length);
      }
    },
    insert({ kind, name }) {
      const { start, end } = snapshot();
      const before = start && !/\s/.test(text[start - 1]) ? " " : "";
      const after =
        end < text.length && /[\s.,!?;:]/.test(text[end]) ? "" : " ";
      replace(before + "[[" + kind + ":" + name + "]]" + after);
    },
    key(event) {
      if (
        event.nativeEvent.isComposing ||
        composing ||
        event.nativeEvent.keyCode === 229
      )
        return;
      if (
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        ((event.key === "Tab" &&
          editList(event.shiftKey ? "outdent" : "Tab")) ||
          (event.key === "Enter" &&
            !event.shiftKey &&
            editList("numberedEnter")))
      ) {
        event.preventDefault();
        return;
      }
      if (
        event.key === "ArrowLeft" &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        !event.shiftKey
      ) {
        const first = root.firstChild?.dataset?.reference;
        if (first) {
          const { start, end } = snapshot();
          if (start === end && start === first.length) {
            event.preventDefault();
            root.ownerDocument.getSelection().collapse(root, 0);
          }
        }
      }
      const key = event.key.toLowerCase();
      if (
        (event.metaKey || event.ctrlKey) &&
        !event.altKey &&
        (key === "z" || key === "y")
      ) {
        event.preventDefault();
        restore(key === "z" && !event.shiftKey);
      }
    },
    paste(event) {
      event.preventDefault();
      const value = event.clipboardData.getData("text/plain");
      if (value) replace(value.replace(/\r\n?/g, "\n"));
    },
    copy(event) {
      const { start, end } = snapshot();
      if (start === end) return;
      event.preventDefault();
      event.clipboardData.setData("text/plain", text.slice(start, end));
      if (event.type === "cut") replace("");
    },
  };
}

export function EntityEditor({
  editor,
  input,
  value,
  onChange,
  onKeyDown,
  ...props
}) {
  const templates = useRef(null);
  useLayoutEffect(() => {
    const view = createEditor(input.current, templates.current, onChange);
    editor.current = view;
    return () => {
      editor.current = null;
      view.destroy();
    };
  }, [editor, input, onChange]);
  useLayoutEffect(() => {
    editor.current.sync(value);
  }, [editor, value]);
  return (
    <>
      <div hidden ref={templates}>
        {Object.keys(entityIcons).map((kind) => (
          <Entity key={kind} kind={kind} name="" />
        ))}
      </div>
      <div
        {...props}
        data-empty={!value || undefined}
        role="textbox"
        aria-label="Message"
        aria-multiline="true"
        ref={input}
        contentEditable
        onBlur={() => editor.current.blur()}
        onInput={() => editor.current.input()}
        onCompositionStart={() => editor.current.composition(true)}
        onCompositionEnd={() => editor.current.composition(false)}
        onKeyDown={(event) => {
          editor.current.key(event);
          if (!event.defaultPrevented) onKeyDown(event, editor.current);
        }}
        onPaste={(event) => editor.current.paste(event)}
        onCopy={(event) => editor.current.copy(event)}
        onCut={(event) => editor.current.copy(event)}
        onDrop={(event) => event.preventDefault()}
      />
    </>
  );
}
