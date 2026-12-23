import React from "react";
import { ConnectionIcon, SkillIcon, ToolIcon } from "../icons";

export const entityIcons = {
  tool: ToolIcon,
  skill: SkillIcon,
  connection: ConnectionIcon,
};

const references = /\[\[(tool|skill|connection):([^\]\r\n]+)\]\]/g;
const draftTokens = new RegExp(
  references.source + "|^([ \\t]*)-(?=[ \\t])",
  "gm",
);

export function splitEntities(text, code = [], draft = false) {
  const parts = [];
  let start = 0;
  let block = 0;
  for (const match of text.matchAll(draft ? draftTokens : references)) {
    const [raw, kind, name, indent] = match;
    const index = match.index + (indent?.length ?? 0);
    while (block < code.length && code[block].end.offset <= index) block++;
    if (block < code.length && code[block].start.offset <= index) continue;
    if (index > start) parts.push(text.slice(start, index));
    parts.push(kind ? { kind, name } : { kind: "bullet", index });
    start = match.index + raw.length;
  }
  if (start < text.length) parts.push(text.slice(start));
  return parts;
}

export function Entity({ kind, name }) {
  const Icon = entityIcons[kind];
  return (
    <span className="eve-lens-entity" data-kind={kind}>
      <Icon aria-hidden="true" />
      <span className="eve-lens-visually-hidden">{kind} </span>
      {name}
    </span>
  );
}
