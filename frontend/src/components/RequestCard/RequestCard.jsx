import React, { useId } from "react";
import { classes } from "../presentation";
import "../components.css";

export function RequestCard({
  icon: Icon,
  title,
  status,
  tone = "neutral",
  children,
  className,
  "aria-describedby": description,
  ...props
}) {
  const id = useId();
  return (
    <section
      aria-labelledby={id}
      aria-describedby={
        [description, status && id + "-status"].filter(Boolean).join(" ") ||
        undefined
      }
      {...props}
      className={classes("even-request-card", className)}
    >
      {Icon && <Icon aria-hidden="true" focusable="false" />}
      <div className="even-request-content">
        <div className="even-request-heading">
          <h3 id={id}>{title}</h3>
          {status && (
            <span
              className="even-request-status"
              data-tone={tone}
              id={id + "-status"}
              role="status"
            >
              {status}
            </span>
          )}
        </div>
        {children}
      </div>
    </section>
  );
}
