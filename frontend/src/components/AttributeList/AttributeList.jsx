import "../components.css";
import React from "react";
import { useState, useId } from "react";
import { TextField } from "../TextField/TextField";
import { CopyButton } from "../CopyButton/CopyButton";
export function serializeValue(value) {
  if (value === undefined) return "undefined";
  if (typeof value === "string") return value;
  return JSON.stringify(
    value,
    (_, item) => (typeof item === "bigint" ? item.toString() : item),
    2,
  );
}
export function AttributeList({ attributes = {} }) {
  const [query, setQuery] = useState("");
  const id = useId();
  const needle = query.toLowerCase();
  const rows = Object.entries(attributes).map(([key, value]) => [
    key,
    serializeValue(value),
  ]);
  const entries = needle
    ? rows.filter(([key, text]) =>
        `${key} ${text}`.toLowerCase().includes(needle),
      )
    : rows;
  return (
    <section
      className="eve-lens-detail-section eve-lens-attributes"
      aria-label="Attributes"
    >
      <TextField
        label="Filter attributes"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      {!entries.length && <p role="status">No matching attributes.</p>}
      <dl>
        {entries.map(([key, value], index) => (
          <React.Fragment key={key}>
            <dt id={`${id}-${index}`}>{key}</dt>
            <dd aria-labelledby={`${id}-${index}`}>
              <pre>{value}</pre>
              <CopyButton label={`Copy ${key}`} value={value} />
            </dd>
          </React.Fragment>
        ))}
      </dl>
    </section>
  );
}
