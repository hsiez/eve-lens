import React, { useLayoutEffect, useRef } from "react";
import { Schema, Slice } from "prosemirror-model";
import { EditorState, TextSelection } from "prosemirror-state";
import { EditorView } from "prosemirror-view";
import { closeHistory, history, redo, undo } from "prosemirror-history";
import { keymap } from "prosemirror-keymap";
import { Entity, entityIcons, splitEntities } from "./entities";

const schema = new Schema({
  nodes: {
    doc: { content: "(text | entity)*", whitespace: "pre" },
    text: {},
    entity: {
      inline: true,
      selectable: false,
      attrs: { kind: {}, name: {} },
      leafText: ({ attrs }) => "[[" + attrs.kind + ":" + attrs.name + "]]",
      toDOM: (node) => ["span", node.type.spec.leafText(node)],
    },
  },
});

function documentFor(text) {
  return schema.node(
    "doc",
    null,
    splitEntities(text).map((part) =>
      typeof part === "string"
        ? schema.text(part)
        : schema.node("entity", part),
    ),
  );
}

function stateFor(text) {
  const doc = documentFor(text);
  return EditorState.create({
    doc,
    selection: TextSelection.atEnd(doc),
    plugins: [
      history(),
      keymap({
        "Mod-z": undo,
        "Shift-Mod-z": redo,
        "Mod-y": redo,
        "Shift-Enter": (state, dispatch) => {
          dispatch(state.tr.insertText("\n"));
          return true;
        },
      }),
    ],
  });
}

export function insertEntity(view, { kind, name }) {
  const { state } = view;
  const { from, to } = state.selection;
  const before = state.doc.textBetween(Math.max(0, from - 1), from);
  const after = state.doc.textBetween(
    to,
    Math.min(to + 1, state.doc.content.size),
  );
  const tr = closeHistory(state.tr);
  if (before && !/\s$/.test(before)) tr.insertText(" ");
  tr.replaceSelectionWith(schema.node("entity", { kind, name }));
  if (!after || !/^[\s.,!?;:]/.test(after)) tr.insertText(" ");
  view.dispatch(tr);
  view.dispatch(closeHistory(view.state.tr));
  view.focus();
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
    const view = new EditorView(
      { mount: input.current },
      {
        state: stateFor(""),
        nodeViews: {
          entity(node) {
            const dom = templates.current
              .querySelector('[data-kind="' + node.attrs.kind + '"]')
              .cloneNode(true);
            dom.append(node.attrs.name);
            return { dom };
          },
        },
        handlePaste(view, event) {
          const text = event.clipboardData?.getData("text/plain");
          if (text)
            view.dispatch(
              view.state.tr.replaceSelection(
                new Slice(documentFor(text).content, 0, 0),
              ),
            );
          return true;
        },
        dispatchTransaction(tr) {
          this.updateState(this.state.apply(tr));
          if (tr.docChanged) onChange(this.state.doc.textContent);
        },
      },
    );
    editor.current = view;
    return () => {
      editor.current = null;
      view.destroy();
    };
  }, [editor, input, onChange]);
  useLayoutEffect(() => {
    const view = editor.current;
    if (view.state.doc.textContent !== value) view.updateState(stateFor(value));
  }, [value, editor]);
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
        onKeyDown={(event) => onKeyDown(event, editor.current)}
      />
    </>
  );
}
