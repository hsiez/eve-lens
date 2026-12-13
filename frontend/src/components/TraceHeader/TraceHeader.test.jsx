import React from "react";
import { expect, test } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { TraceHeader } from "./TraceHeader";
import { tracePageTrace } from "../../test/traceViewerFixtures";

test("keeps the status beside the title and abbreviated IDs with the metrics", () => {
  render(<TraceHeader trace={tracePageTrace} />);
  expect(
    screen.getByRole("heading", { name: tracePageTrace.label }),
  ).toBeVisible();
  expect(screen.getByText("Errors recorded")).toBeVisible();
  const stats = within(screen.getByLabelText("Trace stats"));
  expect(stats.queryByText("Errors recorded")).toBeNull();
  expect(stats.getByText("4.80 s")).toBeVisible();
  expect(stats.getByLabelText(/^Recorded steps:/)).toHaveTextContent(
    /[0-9] steps?$/,
  );
  expect(stats.getByLabelText(/^Input tokens:/)).toHaveTextContent(
    /^[\d,]+ tok in$/,
  );
  expect(stats.getByLabelText(/^Output tokens:/)).toHaveTextContent(
    /^[\d,]+ tok out$/,
  );
  expect(stats.getByLabelText(/^Cost:/)).toHaveTextContent(/^\$/);
  expect(stats.getByText("session").parentElement).toHaveTextContent(
    /^session fixt…port/,
  );
  expect(stats.getByText("trace").parentElement).toHaveTextContent(
    /^trace 1111…1111/,
  );
  expect(
    stats.getByRole("button", { name: "Copy session ID fixt…port" }),
  ).not.toHaveAttribute("title");
  expect(
    stats.getByRole("button", { name: "Copy trace ID 1111…1111" }),
  ).not.toHaveAttribute("title");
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
