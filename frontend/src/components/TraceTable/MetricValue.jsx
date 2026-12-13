import React from "react";
import { Tooltip } from "../Tooltip/Tooltip";

export function MetricValue({ metric, as: Element = "span", children }) {
  const value = (
    <Element aria-label={metric.label} tabIndex={metric.detail ? 0 : undefined}>
      {metric.text}
      {children}
    </Element>
  );
  if (!metric.detail) return value;
  return (
    <Tooltip>
      <Tooltip.Trigger render={value} />
      <Tooltip.Content>{metric.detail}</Tooltip.Content>
    </Tooltip>
  );
}
