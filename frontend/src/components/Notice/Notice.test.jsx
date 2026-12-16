import React from "react";
import { test, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/user-event";
import { Notice } from "./Notice";

test("announces urgent failures separately from ordinary status", () => {
  const { rerender } = render(<Notice>Recorded spans only</Notice>);
  expect(screen.getByRole("status")).toHaveTextContent("Recorded spans only");
  rerender(<Notice urgent>Read failed</Notice>);
  expect(screen.getByRole("alert")).toHaveTextContent("Read failed");
});

test.each([
  ["info", "info"],
  ["warning", "warning"],
  ["inline", "error"],
  ["issue", "error"],
  ["blocked", "error"],
])(
  "%s communicates %s without forcing an interruption",
  (variant, severity) => {
    render(<Notice variant={variant}>Feedback</Notice>);
    expect(screen.getByRole("status")).toHaveAttribute(
      "data-severity",
      severity,
    );
  },
);
