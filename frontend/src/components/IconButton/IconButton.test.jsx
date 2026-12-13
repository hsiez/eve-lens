import React from "react";
import { test, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { IconButton } from "./IconButton";

test("provides a name independently of decorative content", async () => {
  const click = vi.fn(),
    user = userEvent.setup();
  render(
    <IconButton label="Close inspector" onClick={click}>
      ×
    </IconButton>,
  );
  await user.click(screen.getByRole("button", { name: "Close inspector" }));
  expect(click).toHaveBeenCalledOnce();
});

test("keyboard focus shows the icon action once and Escape preserves its accessible name", async () => {
  const user = userEvent.setup();
  render(<IconButton label="Close inspector">×</IconButton>);
  await user.tab();
  const hint = await screen.findByText("Close inspector");
  expect(hint).toBeVisible();
  await user.keyboard("{Escape}");
  expect(hint).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Close inspector" })).toHaveFocus();
});
