import React, { useState } from "react";
import { WorkbenchLayout } from "../components/WorkbenchLayout/WorkbenchLayout";
import { AgentSelector } from "../components/AgentSelector/AgentSelector";
import { TraceToolbar } from "../components/TraceToolbar/TraceToolbar";
import { ResultsState } from "../components/ResultsState/ResultsState";
import { TraceTable } from "../components/TraceTable/TraceTable";
import { InspectorPanel } from "../components/InspectorPanel/InspectorPanel";
import { TraceViewer } from "../components/TraceViewer/TraceViewer";
import { Tabs } from "../components/Tabs/Tabs";
import { Select } from "../components/Select/Select";
import { MessageComposer } from "../components/MessageComposer/MessageComposer";
import { Conversation } from "../components/Conversation/Conversation";
import { Button } from "../components/Button/Button";
import { agents, traceHistory, observedReloads } from "./fixtures";

export function WorkbenchFixture() {
  const [agent, setAgent] = useState("support");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState();
  const [sort, setSort] = useState({
    key: "startedAt",
    direction: "descending",
  });
  const [sessions, setSessions] = useState([]);
  const [sessionId, setSessionId] = useState("");
  const [messages, setMessages] = useState({});
  const [reloads, setReloads] = useState(observedReloads);
  const [history, setHistory] = useState(traceHistory);
  const traces = history
    .filter(
      (item) =>
        item.agentNames.includes(agent) &&
        `${item.traceId} ${item.label}`
          .toLowerCase()
          .includes(query.toLowerCase()),
    )
    .sort((a, b) => {
      const direction = sort.direction === "ascending" ? 1 : -1;
      return (
        direction *
        (sort.key === "startedAt"
          ? new Date(a.startedAt) - new Date(b.startedAt)
          : a.durationMs - b.durationMs)
      );
    });
  return (
    <WorkbenchLayout
      inspector={
        <InspectorPanel
          open={!!selected}
          onClose={() => setSelected(undefined)}
        >
          <InspectorPanel.Header>
            <h2>Inspect execution</h2>
            <InspectorPanel.Close />
          </InspectorPanel.Header>
          <InspectorPanel.Body>
            {selected && (
              <TraceViewer trace={selected} key={selected.traceId}>
                <TraceViewer.Path />
                <TraceViewer.Raw />
              </TraceViewer>
            )}
          </InspectorPanel.Body>
        </InspectorPanel>
      }
    >
      <h1>Lens component workbench</h1>
      <p>Fixture data only. No Eve server or model is contacted.</p>
      <AgentSelector
        agents={agents}
        value={agent}
        onValueChange={(id) => {
          setAgent(id);
          setSelected(undefined);
          setSessionId("");
        }}
      />
      <Tabs defaultValue="traces">
        <Tabs.List label="Workbench views">
          <Tabs.Trigger value="traces">Traces</Tabs.Trigger>
          <Tabs.Trigger value="playground">Playground</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Panel value="traces">
          <TraceToolbar
            query={query}
            onQueryChange={setQuery}
            onRefresh={() => {}}
          >
            <Button
              disabled={agent !== "support"}
              onClick={() => {
                const time = Date.parse(history[0].startedAt) + 60_000;
                setReloads([
                  ...reloads,
                  {
                    id: `fixture-reload-${time}`,
                    type: "agent.reloaded",
                    observedAt: new Date(time).toISOString(),
                  },
                ]);
                setHistory([
                  {
                    ...traceHistory[0],
                    traceId: time.toString(16).padStart(32, "0"),
                    label: "Check deployment after reload",
                    startedAt: new Date(time + 1000).toISOString(),
                  },
                  ...history,
                ]);
              }}
            >
              Simulate reload and trace (fixture)
            </Button>
          </TraceToolbar>
          <ResultsState
            state={traces.length ? "ready" : query ? "no-matches" : "empty"}
          >
            <TraceTable
              traces={traces}
              reloads={agent === "support" ? reloads : []}
              sort={sort}
              onSortChange={setSort}
              selectedTrace={selected}
              onSelectTrace={setSelected}
            />
          </ResultsState>
        </Tabs.Panel>
        <Tabs.Panel value="playground">
          <Select
            label="Session"
            disabled={!sessions.some((session) => session.agentId === agent)}
            options={[
              { value: "", label: "Select a session", disabled: true },
              ...sessions
                .filter((session) => session.agentId === agent)
                .map(({ id }) => ({ value: id, label: id })),
            ]}
            value={sessionId}
            onValueChange={setSessionId}
          />
          <Button
            onClick={() => {
              const id = `fixture-${sessions.length + 1}`;
              setSessions([...sessions, { id, agentId: agent }]);
              setSessionId(id);
            }}
          >
            New session
          </Button>
          <Conversation key={sessionId} messages={messages[sessionId] ?? []} />
          <MessageComposer
            key={`composer-${sessionId}`}
            disabled={!sessionId}
            onSend={async (content) => {
              setMessages((previous) => ({
                ...previous,
                [sessionId]: [
                  ...(previous[sessionId] ?? []),
                  { id: `message-${Date.now()}`, role: "user", content },
                ],
              }));
            }}
          />
        </Tabs.Panel>
      </Tabs>
    </WorkbenchLayout>
  );
}
