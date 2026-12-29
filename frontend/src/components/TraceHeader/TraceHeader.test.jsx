import React from "react";
import { expect, test } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { TraceHeader } from "./TraceHeader";
import { tracePageTrace } from "../../test/traceViewerFixtures";

test("shows the message heading and abbreviated IDs without a status badge", () => {
  render(<TraceHeader trace={tracePageTrace} />);
  expect(
    screen.getByRole("heading", { name: tracePageTrace.label }),
  ).toBeVisible();
  expect(screen.queryByText("Errors recorded")).toBeNull();
  const stats = within(screen.getByLabelText("Trace stats"));
  for (const caption of ["Timing", "Steps", "Usage", "IDs"]) {
    expect(stats.getByText(caption, { selector: "span" })).toBeVisible();
  }
  const timing = within(stats.getByLabelText("Timing"));
  const steps = within(stats.getByLabelText("Steps"));
  const usage = within(stats.getByLabelText("Usage"));
  const ids = within(stats.getByLabelText("IDs"));
  expect(timing.getByText("Time")).toBeInTheDocument();
  expect(timing.getByText("s").parentElement).toHaveTextContent(/^4\.80 s$/);
  expect(steps.getByLabelText(/^Recorded steps:/)).toHaveTextContent(
    /[0-9] steps?$/,
  );
  expect(usage.getByLabelText(/^Input tokens:/)).toHaveTextContent(
    /^[\d,]+ tok in$/,
  );
  expect(usage.getByLabelText(/^Output tokens:/)).toHaveTextContent(
    /^[\d,]+ tok out$/,
  );
  expect(usage.getByLabelText(/^Cost:/)).toHaveTextContent(/^\$/);
  expect(ids.getByText("session").parentElement).toHaveTextContent(
    /^session fixt…port/,
  );
  expect(ids.getByText("trace").parentElement).toHaveTextContent(
    /^trace 1111…1111/,
  );
  expect(
    ids.getByRole("button", { name: "Copy session ID fixt…port" }),
  ).not.toHaveAttribute("title");
  expect(
    ids.getByRole("button", { name: "Copy trace ID 1111…1111" }),
  ).not.toHaveAttribute("title");
});

test("omits the success badge on a trace without errors", () => {
  render(<TraceHeader trace={{ ...tracePageTrace, errorSpanCount: 0 }} />);
  expect(screen.getByRole("heading")).toHaveAccessibleName(
    tracePageTrace.label,
  );
  expect(screen.queryByText("No recorded errors")).toBeNull();
});

test("keyboard focus skips full costs and reveals partial token coverage", async () => {
  const user = userEvent.setup();
  render(
    <TraceHeader
      trace={{
        ...tracePageTrace,
        stepCount: 4,
        inputTokens: 3129,
        usageCoverage: { inputTokens: 3 },
        costUsd: 0.0000784,
      }}
    />,
  );
  const steps = screen.getByLabelText(/^Recorded steps:/);
  expect(steps).not.toHaveAttribute("title");
  const cost = screen.getByLabelText("Cost: $0.0000784");
  expect(cost.textContent).toBe("$0.0000784");
  expect(cost).not.toHaveAttribute("data-base-ui-tooltip-trigger");
  expect(cost.tabIndex).toBe(-1);
  const detail =
    "Input tokens: 3,129, partial total from 3 of 4 recorded steps";
  const tokens = screen.getByLabelText(detail);
  await user.tab();
  await user.tab();
  expect(tokens).toHaveFocus();
  const hint = await screen.findByText(detail);
  expect(hint).toBeVisible();
  await user.keyboard("{Escape}");
  expect(hint).not.toBeInTheDocument();
  expect(tokens).toHaveFocus();
});

test("uses a readable heading for an empty message", () => {
  render(<TraceHeader trace={{ ...tracePageTrace, label: "  " }} />);
  expect(screen.getByRole("heading")).toHaveAccessibleName(
    "Recorded execution",
  );
});
