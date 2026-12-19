import React from "react";
import { Tooltip } from "../Tooltip/Tooltip";
import { relativeTime } from "./relativeTime";

const clockFormat = {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
};

const formats = {
  compact: { month: "short", day: "numeric" },
  time: { timeStyle: "medium" },
  clock: clockFormat,
  detail: { dateStyle: "medium", timeStyle: "long" },
  full: { dateStyle: "medium", timeStyle: "medium" },
};
const formatters = new Map();
function dateFormat(format, locale, timeZone) {
  const key = JSON.stringify([format, locale, timeZone]);
  if (!formatters.has(key)) {
    const formatter = new Intl.DateTimeFormat(locale, {
      ...(formats[format] ?? formats.full),
      timeZone,
    });
    if (formatters.size >= 32) formatters.clear();
    formatters.set(key, formatter);
  }
  return formatters.get(key);
}
export function Timestamp({
  value,
  timeZone,
  locale,
  emphasis = "uniform",
  format = "full",
  now = Date.now(),
  interactive = true,
  tooltipDetail,
}) {
  const date = value == null ? null : new Date(value);
  if (!date || !Number.isFinite(date.getTime()))
    return <span>Unknown time</span>;
  const displayFormatter = dateFormat(format, locale, timeZone);
  const displayParts =
    format === "compact"
      ? [
          { type: "date", value: displayFormatter.format(date) },
          { type: "literal", value: " " },
          {
            type: "hour",
            value: dateFormat("clock", locale, timeZone).format(date),
          },
        ]
      : emphasis === "time"
        ? displayFormatter.formatToParts(date)
        : [];
  const display =
    (format === "relative" ? relativeTime(date, now, locale) : undefined) ??
    (format === "compact"
      ? displayParts.map(({ value }) => value).join("")
      : displayFormatter.format(date));
  if (!interactive)
    return (
      <time className="eve-lens-timestamp" dateTime={date.toISOString()}>
        {display}
      </time>
    );
  const formatter = dateFormat("detail", locale, timeZone);
  const zone = formatter.resolvedOptions().timeZone;
  const local = formatter.format(date);
  const utc = dateFormat("detail", locale, "UTC").format(date);
  const label = timeZone ? zone : `Local (${zone})`;
  const accessibleLabel = [
    tooltipDetail && `${tooltipDetail.label}: ${tooltipDetail.value}`,
    format === "relative" && display,
    `${label}: ${local}`,
    `UTC: ${utc}`,
  ]
    .filter(Boolean)
    .join("; ");
  return (
    <Tooltip>
      <Tooltip.Trigger
        render={(props) => (
          <time
            {...props}
            className="eve-lens-timestamp"
            data-emphasis={emphasis}
            dateTime={date.toISOString()}
            tabIndex={0}
            aria-label={accessibleLabel}
          />
        )}
      >
        {emphasis === "time"
          ? displayParts.map(({ type, value }, index) => (
              <span
                key={index}
                className={
                  ["hour", "minute", "second", "dayPeriod"].includes(type)
                    ? "eve-lens-timestamp-clock"
                    : "eve-lens-timestamp-context"
                }
              >
                {value}
              </span>
            ))
          : display}
      </Tooltip.Trigger>
      <Tooltip.Content className="eve-lens-timestamp-tooltip">
        <dl className="eve-lens-timestamp-details">
          {tooltipDetail && (
            <div>
              <dt>{tooltipDetail.label}</dt>
              <dd>{tooltipDetail.value}</dd>
            </div>
          )}
          <div>
            <dt>{label}</dt>
            <dd>{local}</dd>
          </div>
          <div>
            <dt>UTC</dt>
            <dd>{utc}</dd>
          </div>
        </dl>
      </Tooltip.Content>
    </Tooltip>
  );
}
