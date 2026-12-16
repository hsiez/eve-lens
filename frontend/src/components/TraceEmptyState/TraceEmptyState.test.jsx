import React from "react";
import { test, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Button } from "../Button/Button";
import { TraceEmptyState } from "./TraceEmptyState";

test("the decorative grid leaves the recovery action first in the tab order", async () => {
  const user = userEvent.setup();
  const refresh = vi.fn();
  render(
    <TraceEmptyState urgent action={<Button onClick={refresh}>Refresh</Button>}>
      Trace no longer available
    </TraceEmptyState>,
  );
  const alert = screen.getByRole("alert");
  expect(alert).toHaveTextContent("Trace no longer available");
  await user.tab();
  expect(within(alert).getByRole("button", { name: "Refresh" })).toHaveFocus();
  await user.keyboard("{Enter}");
  expect(refresh).toHaveBeenCalledOnce();
});
