import { classes } from "../presentation";
import React from "react";
import { InfoIcon, IssueIcon, WarningIcon } from "../icons";

const icons = {
  neutral: InfoIcon,
  info: InfoIcon,
  warning: WarningIcon,
  error: IssueIcon,
};

const severityByVariant = {
  info: "info",
  warning: "warning",
  issue: "error",
  inline: "error",
  blocked: "error",
};

export function Notice({
  children,
  urgent = false,
  variant = "info",
  severity = severityByVariant[variant],
  action,
  ...props
}) {
  const Icon = icons[severity];
  const Element = variant === "inline" ? "span" : "div";
  return (
    <Element
      {...props}
      className={classes("even-notice", props.className)}
      data-variant={variant}
      data-severity={severity}
      role={urgent ? "alert" : (props.role ?? "status")}
    >
      <Icon className="even-notice-icon" aria-hidden="true" focusable="false" />
      <Element className="even-notice-message">{children}</Element>
      {action && <Element className="even-notice-actions">{action}</Element>}
    </Element>
  );
}
