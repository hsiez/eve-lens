import {
  useRef,
  useState,
  type ComponentType,
  type PropsWithChildren,
} from "react";
import { Button } from "eve-lens-ui/components/Button";
import { Conversation } from "eve-lens-ui/components/Conversation";
import { Duration } from "eve-lens-ui/components/Duration";
import { TraceViewer } from "eve-lens-ui/components/TraceViewer";
import { OpenExecutionIcon, SelectedIcon } from "eve-lens-ui/icons";
import type { DemoTrace } from "./DemoExperience";

type SharedComponent = ComponentType<
  PropsWithChildren<Record<string, unknown>>
>;
const UiButton = Button as unknown as SharedComponent;
const UiConversation = Conversation as unknown as SharedComponent;
const SinglePane = TraceViewer.SinglePane as unknown as SharedComponent;

export function MobileDemo({
  messages,
  trace,
}: {
  messages: { id: string; role: string; parts: { text: string }[] }[];
  trace: DemoTrace;
}) {
  const [showTrace, setShowTrace] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const spans = trace.spans.filter(
    ({ attributes }) =>
      "gen_ai.tool.call.arguments" in attributes &&
      "gen_ai.tool.call.result" in attributes,
  );

  function switchView() {
    setShowTrace(!showTrace);
    heading.current?.focus({ preventScroll: true });
    heading.current
      ?.closest(".lens-tour")
      ?.scrollIntoView({ block: "nearest" });
  }

  return (
    <div className="lens-tour">
      <h3
        ref={heading}
        tabIndex={-1}
        className={showTrace ? "eve-lens-visually-hidden" : "lens-tour-title"}
      >
        {showTrace ? "Execution trace" : trace.label}
      </h3>
      {showTrace ? (
        <SinglePane trace={{ ...trace, spans }}>
          <UiButton
            className="lens-tour-back"
            variant="ghost"
            onClick={switchView}
          >
            <OpenExecutionIcon aria-hidden="true" /> Back to chat
          </UiButton>
        </SinglePane>
      ) : (
        <div className="lens-tour-chat">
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
            <span>{trace.stepCount} steps</span>
            <Duration
              milliseconds={trace.durationMs}
              unitClassName="eve-lens-home-trace-page-metric-label"
            />
            <span>${trace.costUsd.toFixed(4)}</span>
          </div>
          <UiButton variant="primary" onClick={switchView}>
            View trace <OpenExecutionIcon aria-hidden="true" />
          </UiButton>
        </div>
      )}
    </div>
  );
}
