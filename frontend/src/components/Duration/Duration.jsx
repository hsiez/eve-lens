import React from "react";

function durationParts(milliseconds) {
  if (
    milliseconds == null ||
    !Number.isFinite(milliseconds) ||
    milliseconds < 0
  )
    return ["Unknown duration"];
  return milliseconds < 1000
    ? [Math.round(milliseconds), "ms"]
    : [(milliseconds / 1000).toFixed(2), "s"];
}

export function formatDuration(milliseconds) {
  return durationParts(milliseconds).join(" ");
}

export function Duration({ milliseconds, unitClassName }) {
  if (!unitClassName) return <span>{formatDuration(milliseconds)}</span>;
  const [value, unit] = durationParts(milliseconds);
  if (!unit) return <span>{value}</span>;
  return (
    <span>
      {value} <span className={unitClassName}>{unit}</span>
    </span>
  );
}
