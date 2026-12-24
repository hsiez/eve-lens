import {
  useRef,
  useState,
  type ComponentType,
  type PropsWithChildren,
} from "react";
import { Conversation } from "eve-lens-ui/components/Conversation";
import { Duration } from "eve-lens-ui/components/Duration";
import { PayloadViewer } from "eve-lens-ui/components/PayloadViewer";
import { TraceHeader } from "eve-lens-ui/components/TraceHeader";
import { TracePath } from "eve-lens-ui/components/TracePath";
import type { DemoTrace } from "./DemoExperience";
import { Button } from "eve-lens-ui/components/Button";
import {
  ChatIcon,
  OpenExecutionIcon,
  RefreshIcon,
  SelectedIcon,
  ToolIcon,
  TraceIcon,
} from "eve-lens-ui/icons";

const UiButton = Button as unknown as ComponentType<
  PropsWithChildren<Record<string, unknown>>
>;
const scenes = [
  { name: "Run", Icon: ChatIcon },
  { name: "Trace", Icon: TraceIcon },
  { name: "Inspect", Icon: ToolIcon },
];

type SharedComponent = ComponentType<Record<string, unknown>>;
const UiConversation = Conversation as unknown as SharedComponent;
const UiPayloadViewer = PayloadViewer as unknown as SharedComponent;
const UiTracePath = TracePath as unknown as SharedComponent;
const UiTraceHeader = TraceHeader as unknown as SharedComponent;

export function MobileDemo({
  messages,
  trace,
}: {
  messages: { id: string; role: string; parts: { text: string }[] }[];
  trace: DemoTrace;
}) {
  const calls = trace.spans.flatMap((span) => {
    const attributes: Record<string, unknown> = span.attributes;
    const input = attributes["gen_ai.tool.call.arguments"];
    const output = attributes["gen_ai.tool.call.result"];
    const name =
      attributes["gen_ai.tool.name"] ?? attributes["agent.action.name"];
    if (
      typeof input !== "string" ||
      typeof output !== "string" ||
      typeof name !== "string"
    )
      return [];
    return [{ span, name, input, output }];
  });
  const [scene, setScene] = useState(0);
  const [selected, setSelected] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const call = calls[selected];
  if (!call) return null;

  function navigate(next: number, index = selected) {
    setSelected(index);
    setScene(next);
    heading.current?.focus({ preventScroll: true });
  }

  return (
    <div className="lens-tour">
      <ol className="lens-tour-progress" aria-label="Demo progress">
        {scenes.map(({ name, Icon }, index) => (
          <li key={name} aria-current={index === scene ? "step" : undefined}>
            <Icon aria-hidden="true" /> {name}
          </li>
        ))}
      </ol>
      <div className="lens-tour-body">
        <h3
          ref={heading}
          tabIndex={-1}
          className={scene === 1 ? "eve-lens-visually-hidden" : undefined}
        >
          <span className="eve-lens-visually-hidden">
            {scenes[scene].name}, step {scene + 1} of 3.{" "}
          </span>
          {scene === 2 ? call.name : trace.label}
        </h3>
        {scene === 0 && (
          <>
            <UiConversation
              appearance="chat"
              headingLevel={4}
              messages={messages.map((message) => ({
                ...message,
                content: message.parts.map((part) => part.text).join(""),
              }))}
            />
            <div className="lens-tour-metrics">
              <SelectedIcon aria-hidden="true" />
              {trace.stepCount} steps ·{" "}
              <Duration
                milliseconds={trace.durationMs}
                unitClassName="eve-lens-home-trace-page-metric-label"
              />{" "}
              · ${trace.costUsd.toFixed(4)}
            </div>
          </>
        )}
        {scene === 1 && (
          <>
            <UiTraceHeader trace={trace} />
            <UiTracePath
              spans={calls.map(({ span }) => span)}
              selectedSpanId={call.span.spanId}
              onSelectSpan={(id: string) =>
                navigate(
                  2,
                  calls.findIndex(({ span }) => span.spanId === id),
                )
              }
            />
          </>
        )}
        {scene === 2 && (
          <>
            <div className="lens-tour-metrics">
              <SelectedIcon aria-hidden="true" /> Completed in
              <Duration
                milliseconds={
                  Number(
                    BigInt(call.span.endTimeNs) - BigInt(call.span.startTimeNs),
                  ) / 1_000_000
                }
                unitClassName="eve-lens-home-trace-page-metric-label"
              />
            </div>
            <UiPayloadViewer
              label="Input"
              toolbar="Input"
              value={call.input}
              highlightJson
              copyKind="input"
            />
            <UiPayloadViewer
              label="Output"
              toolbar="Output"
              value={call.output}
              copyKind="output"
            />
          </>
        )}
      </div>
      <div className="lens-tour-actions">
        {scene > 0 && (
          <UiButton variant="ghost" onClick={() => navigate(scene - 1)}>
            <OpenExecutionIcon aria-hidden="true" />{" "}
            {scene === 1 ? "Back" : "Trace"}
          </UiButton>
        )}
        <UiButton
          variant="primary"
          onClick={() =>
            navigate((scene + 1) % scenes.length, scene === 2 ? 0 : selected)
          }
        >
          {scene === 0
            ? "View execution trace"
            : scene === 1
              ? "Inspect"
              : "Replay"}
          {scene === 2 ? (
            <RefreshIcon aria-hidden="true" />
          ) : (
            <OpenExecutionIcon aria-hidden="true" />
          )}
        </UiButton>
      </div>
    </div>
  );
}
