import React from "react";
import { ConnectionIcon, SkillIcon, ToolIcon } from "../icons";

export const entityIcons = {
  tool: ToolIcon,
  skill: SkillIcon,
  connection: ConnectionIcon,
};

export function splitEntities(text) {
  const parts = [];
  let start = 0;
  for (const match of text.matchAll(
    /\[\[(tool|skill|connection):([^\]\r\n]+)\]\]/g,
  )) {
    if (match.index > start) parts.push(text.slice(start, match.index));
    parts.push({ kind: match[1], name: match[2] });
    start = match.index + match[0].length;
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

export function EntityText({ text }) {
  return (
    <p>
      {splitEntities(text).map((part, index) =>
        typeof part === "string" ? part : <Entity key={index} {...part} />,
      )}
    </p>
  );
}
