import React from "react";
import { test, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Button } from "../Button/Button";
import { ApprovalIcon } from "../icons";
import { RequestCard } from "./RequestCard";

test("each request has its own title and status and only its actions take focus", async () => {
  const user = userEvent.setup(),
    retry = vi.fn();
  render(
    <>
      <RequestCard
        icon={ApprovalIcon}
        title="Check permissions"
        status="Paused"
      >
        <Button onClick={retry}>Retry</Button>
      </RequestCard>
      <RequestCard
        title="Connect account"
        status="Sign-in failed"
        tone="error"
      />
    </>,
  );
  const first = screen.getByRole("region", { name: "Check permissions" });
  expect(first).toHaveAccessibleDescription("Paused");
  expect(
    screen.getByRole("region", { name: "Connect account" }),
  ).toHaveAccessibleDescription("Sign-in failed");
  await user.tab();
  expect(within(first).getByRole("button")).toHaveFocus();
  await user.keyboard("{Enter}");
  expect(retry).toHaveBeenCalledOnce();
});
