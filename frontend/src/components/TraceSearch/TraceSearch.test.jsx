import React, { useState } from "react";
import { test, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { TraceSearch } from "./TraceSearch";
import { parseTraceQuery, removeQueryToken } from "../../search/traceSearch";
const suggestions = [
  { query: "tool:read_logs" },
  { query: "tool:publish_release" },
];
function Example(props) {
  const [value, setValue] = useState(props.initialValue ?? "");
  return (
    <TraceSearch
      value={value}
      onValueChange={setValue}
      tokens={parseTraceQuery(value).tokens}
      onRemoveToken={(token) => setValue(removeQueryToken(value, token))}
      suggestions={suggestions}
      {...props}
    />
  );
}
test("Base UI navigates suggestions, commits a query, dismisses and clears", async () => {
  const user = userEvent.setup();
  const commit = vi.fn();
  render(<Example onCommit={commit} />);
  const input = screen.getByRole("combobox", { name: "Search traces" });
  expect(input).toHaveAttribute("placeholder", "Search traces...");
  expect(screen.queryByText("Search traces", { selector: "label" })).toBeNull();
  await user.click(input);
  expect(
    screen.getByRole("listbox", { name: "Search suggestions" }),
  ).toBeVisible();
  expect(screen.getByRole("group", { name: "Suggestions" })).toBeVisible();
  expect(screen.queryByRole("group", { name: "Recent queries" })).toBeNull();
  await user.keyboard("{ArrowDown}{Enter}");
  expect(input).toHaveValue("tool:read_logs");
  expect(input).toHaveAccessibleName("Search traces");
  expect(commit).toHaveBeenCalledWith("tool:read_logs");
  expect(screen.queryByRole("listbox")).toBeNull();
  await user.click(input);
  await user.keyboard("{Escape}");
  expect(input).toHaveFocus();
  expect(screen.queryByRole("listbox")).toBeNull();
  await user.click(screen.getByRole("button", { name: "Clear search" }));
  expect(input).toHaveValue("");
});
test("puts recent queries first, skips duplicate suggestions, and filters history while editing", async () => {
  const user = userEvent.setup();
  const commit = vi.fn();
  render(
    <Example
      recentQueries={["agent:support", "tool:read_logs"]}
      onCommit={commit}
    />,
  );
  const input = screen.getByRole("combobox");
  await user.click(input);
  const list = () => within(screen.getByRole("listbox"));
  expect(list().getAllByRole("group")).toHaveLength(2);
  const [first, second, third] = list().getAllByRole("option");
  expect(first).toHaveAccessibleName("agent:support");
  expect(second).toHaveAccessibleName("tool:read_logs");
  expect(third).toHaveAccessibleName("tool:publish_release");
  expect(
    list().getAllByRole("option", { name: /tool:read_logs/ }),
  ).toHaveLength(1);
  await user.keyboard("{ArrowDown}{Enter}");
  expect(commit).toHaveBeenCalledWith("agent:support");
  await user.click(input);
  expect(
    within(list().getByRole("group", { name: "Recent queries" })).getAllByRole(
      "option",
    ),
  ).toHaveLength(2);
  await user.clear(input);
  await user.type(input, "tool:rea");
  expect(
    within(list().getByRole("group", { name: "Recent queries" })).getAllByRole(
      "option",
    ),
  ).toHaveLength(1);
  expect(list().queryByRole("option", { name: "agent:support" })).toBeNull();
});
test("free text submits without forcing a suggestion and links validation", async () => {
  const user = userEvent.setup();
  const commit = vi.fn();
  render(<Example onCommit={commit} error="Close the quote" />);
  const input = screen.getByRole("combobox");
  expect(input).toHaveAttribute("aria-invalid", "true");
  expect(input).toHaveAccessibleDescription(
    expect.stringContaining("Close the quote"),
  );
  await user.type(input, "ECONNRESET{Enter}");
  expect(commit).toHaveBeenCalledWith("ECONNRESET");
});
test("instances keep input values and popup selection independent; disabled blocks input", async () => {
  const user = userEvent.setup();
  render(
    <>
      <Example label="First search" />
      <Example label="Second search" />
      <Example label="Unavailable search" disabled />
    </>,
  );
  const first = screen.getByRole("combobox", { name: "First search" });
  await user.click(first);
  await user.click(
    screen.getByRole("option", { name: /tool:publish_release/ }),
  );
  expect(first).toHaveValue("tool:publish_release");
  expect(screen.getByRole("combobox", { name: "Second search" })).toHaveValue(
    "",
  );
  expect(
    within(
      screen.getByRole("search", { name: "Unavailable search" }),
    ).getByRole("combobox"),
  ).toBeDisabled();
});

test("passes cancellation details through without committing a rejected suggestion", async () => {
  const user = userEvent.setup();
  const commit = vi.fn();
  render(
    <TraceSearch
      value=""
      onValueChange={(_value, details) => details.cancel()}
      onCommit={commit}
      suggestions={suggestions}
    />,
  );
  await user.click(screen.getByRole("combobox"));
  await user.click(screen.getByRole("option", { name: /tool:read_logs/ }));
  expect(screen.getByRole("combobox")).toHaveValue("");
  expect(commit).not.toHaveBeenCalled();
});

test("removes individual field tokens and restores the editable query from the bar", async () => {
  const user = userEvent.setup();
  const query = 'tool:read_logs output:"connection reset" request';
  render(<Example initialValue={query} />);
  const input = screen.getByRole("combobox", { name: "Search traces" });
  const removeTool = screen.getByRole("button", {
    name: "Remove tool:read_logs filter",
  });

  await user.click(screen.getByText("tool:read_logs", { selector: "label" }));
  expect(input).toHaveFocus();
  expect(input).toHaveValue(query);
  await user.tab();
  expect(removeTool).toHaveFocus();
  await user.keyboard("{Enter}");
  expect(input).toHaveFocus();
  expect(input).toHaveValue('output:"connection reset" request');
  expect(
    screen.queryByRole("button", { name: "Remove tool:read_logs filter" }),
  ).toBeNull();

  await user.tab();
  expect(
    screen.getByRole("button", {
      name: 'Remove output:"connection reset" filter',
    }),
  ).toHaveFocus();
  await user.keyboard(" ");
  expect(input).toHaveValue("request");
  await user.tab();
  expect(screen.getByRole("button", { name: "Clear search" })).toHaveFocus();
  await user.keyboard("{Enter}");
  expect(input).toHaveValue("");
});
