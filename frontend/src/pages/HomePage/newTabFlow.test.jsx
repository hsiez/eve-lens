import React from "react";
import { expect, test, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HomePage } from "./HomePage";

vi.mock("./PlaygroundTab", () => ({
  PlaygroundTab: ({ initialAgentId, sessionId }) => (
    <section aria-label="Selected chat">
      {initialAgentId} {sessionId}
    </section>
  ),
}));

const agents = [
  { id: "support", name: "Support" },
  { id: "research", name: "Research" },
];
const dataSource = () => ({
  search: vi
    .fn()
    .mockResolvedValue({ results: [], coverage: { complete: true } }),
  sessions: vi.fn().mockResolvedValue({
    sessions: [{ id: "saved-research", agentId: "research" }],
  }),
});

test("multi-agent New Chat opens directly in the launcher tab with no agent selected", async () => {
  const user = userEvent.setup(),
    source = dataSource();
  render(<HomePage agents={agents} dataSource={source} />);
  expect(source.sessions).not.toHaveBeenCalled();
  await user.click(
    screen.getByRole("button", { name: "New tab", exact: true }),
  );
  const id = screen.getByRole("tab", { name: "+ New Tab", exact: true }).id;
  await user.click(
    screen.getByRole("button", { name: "New Chat", exact: true }),
  );
  expect(
    await screen.findByRole("region", { name: "Selected chat" }),
  ).toHaveTextContent(/^$/);
  const chat = screen.getByRole("tab", { name: "Playground 1", exact: true });
  expect(chat.id).toBe(id);
  expect(chat).toHaveFocus();
  expect(
    screen.getByRole("tab", { name: "Traces", exact: true }),
  ).toBeVisible();
});

test("session-list failure can be retried before resuming the selected session in the same tab", async () => {
  const user = userEvent.setup(),
    source = dataSource();
  source.sessions.mockRejectedValueOnce(new Error("Sessions unavailable"));
  render(<HomePage agents={agents} dataSource={source} />);
  await user.click(
    screen.getByRole("button", { name: "New tab", exact: true }),
  );
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Sessions unavailable",
  );
  await user.click(
    screen.getByRole("button", { name: "New tab", exact: true }),
  );
  const resume = await screen.findByRole("button", {
    name: "Untitled chat Research · Activity unavailable",
  });
  const id = screen.getByRole("tab", {
    name: "+ New Tab",
    exact: true,
    selected: true,
  }).id;
  await user.click(resume);
  expect(
    await screen.findByRole("region", { name: "Selected chat" }),
  ).toHaveTextContent("research saved-research");
  expect(
    screen.getByRole("tab", { name: "Playground 1", exact: true }).id,
  ).toBe(id);
  expect(source.sessions).toHaveBeenCalledTimes(2);
});

test("reopening the launcher supersedes an unfinished catalog request and unmount releases the remaining request", async () => {
  const user = userEvent.setup(),
    source = dataSource();
  source.sessions.mockImplementation(() => new Promise(() => {}));
  const { unmount } = render(<HomePage agents={agents} dataSource={source} />);
  await user.click(
    screen.getByRole("button", { name: "New tab", exact: true }),
  );
  const first = source.sessions.mock.calls[0][0].signal;
  expect(first.aborted).toBe(false);
  expect(screen.getByRole("status")).toHaveTextContent("Loading sessions…");
  await user.click(
    screen.getByRole("button", { name: "New tab", exact: true }),
  );
  await waitFor(() => expect(first.aborted).toBe(true));
  const second = source.sessions.mock.calls[1][0].signal;
  expect(second.aborted).toBe(false);
  unmount();
  expect(second.aborted).toBe(true);
});

test("an empty dashboard opens a fresh chat and keeps the dashboard available", async () => {
  const user = userEvent.setup();
  render(<HomePage agents={agents} dataSource={dataSource()} />);
  await user.click(await screen.findByRole("button", { name: "Open chat" }));
  expect(
    await screen.findByRole("region", { name: "Selected chat" }),
  ).toHaveTextContent(/^$/);
  expect(
    screen.getByRole("tab", { name: "Playground 1", exact: true }),
  ).toHaveFocus();
  await user.click(screen.getByRole("tab", { name: "Traces", exact: true }));
  expect(await screen.findByText("No recorded traces yet.")).toBeVisible();
});

test("an empty dashboard without agents omits the chat action", () => {
  render(<HomePage agents={[]} traces={[]} />);
  expect(screen.getByText("No recorded traces yet.")).toBeVisible();
  expect(screen.queryByRole("button", { name: "Open chat" })).toBeNull();
});
