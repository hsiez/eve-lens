import React from "react";
import { expect, test } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { WorkbenchFixture } from "./WorkbenchFixture";

test("creates an isolated playground session and sends text through the composer", async () => {
  const user = userEvent.setup();
  render(<WorkbenchFixture />);
  await user.click(screen.getByRole("tab", { name: "Playground" }));
  expect(screen.getByRole("button", { name: "Send message" })).toBeDisabled();
  await user.click(screen.getByRole("button", { name: "New session" }));
  await user.type(
    screen.getByRole("textbox", { name: "Message" }),
    "Inspect deployment",
  );
  await user.click(screen.getByRole("button", { name: "Send message" }));
  expect(screen.getByRole("log")).toHaveTextContent("Inspect deployment");
  await user.click(screen.getByRole("button", { name: "New session" }));
  expect(screen.getByRole("log")).not.toHaveTextContent("Inspect deployment");
  await user.click(screen.getByRole("combobox", { name: "Session" }));
  await user.click(await screen.findByRole("option", { name: "fixture-1" }));
  expect(screen.getByRole("log")).toHaveTextContent("Inspect deployment");
});

test("filtering the fixture hides edge reloads and clearing the filter restores the dividers", async () => {
  const user = userEvent.setup();
  render(<WorkbenchFixture />);
  expect(screen.getAllByText("Agent Reloaded")).toHaveLength(1);
  await user.click(
    screen.getByRole("button", { name: "Simulate reload and trace (fixture)" }),
  );
  const kinds = () =>
    screen
      .getAllByRole("row")
      .slice(1)
      .map((row) => row.dataset.rowKind);
  const full = [
    "trace",
    "reload",
    "trace",
    "trace",
    "reload",
    "trace",
    "trace",
  ];
  expect(kinds()).toEqual(full);
  const search = screen.getByRole("searchbox", { name: "Search traces" });
  await user.type(search, "status");
  expect(kinds()).toEqual(["trace"]);
  await user.clear(search);
  await user.type(search, "check");
  expect(kinds()).toEqual(["trace"]);
  await user.clear(search);
  expect(kinds()).toEqual(full);
});
