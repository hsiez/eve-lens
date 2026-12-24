import {
  useRef,
  useState,
  type ComponentType,
  type PropsWithChildren,
} from "react";
import { Button } from "eve-lens-ui/components/Button";
import {
  ActivityDisclosureIcon,
  AgentIcon,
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

type Call = {
  name: string;
  duration: string;
  input: Record<string, string | number>;
  output: string;
};

export function MobileDemo({
  prompt,
  summary,
  trace,
  calls,
}: {
  prompt: string;
  summary: string;
  trace: {
    label: string;
    durationMs: number;
    stepCount: number;
    costUsd: number;
  };
  calls: Call[];
}) {
  const [scene, setScene] = useState(0);
  const [selected, setSelected] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const call = calls[selected];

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
        <h3 ref={heading} tabIndex={-1}>
          <span className="eve-lens-visually-hidden">
            {scenes[scene].name}, step {scene + 1} of 3.{" "}
          </span>
          {scene === 2 ? call.name : trace.label}
        </h3>
        {scene === 0 && (
          <>
            <p className="lens-tour-prompt">{prompt}</p>
            <div>
              <strong className="lens-tour-agent">
                <AgentIcon aria-hidden="true" /> Support
              </strong>
              <p>{summary}</p>
            </div>
          </>
        )}
        {scene !== 2 ? (
          <div className="lens-tour-metrics">
            <SelectedIcon aria-hidden="true" />
            {trace.stepCount} steps · {trace.durationMs / 1000} s · $
            {trace.costUsd.toFixed(4)}
          </div>
        ) : (
          <>
            <div className="lens-tour-metrics">
              <SelectedIcon aria-hidden="true" /> Completed in {call.duration}
            </div>
            <div className="lens-tour-field">
              Input
              <dl>
                {Object.entries(call.input).map(([key, value]) => (
                  <div key={key}>
                    <dt>{key}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className="lens-tour-field">
              Output<p>{call.output}</p>
            </div>
          </>
        )}
        {scene === 1 && (
          <div className="lens-tour-path">
            <strong className="lens-tour-agent">
              <AgentIcon aria-hidden="true" /> Support
            </strong>
            {calls.map(({ name, duration }, index) => (
              <UiButton
                key={name}
                data-selected={index === selected || undefined}
                aria-label={name + ", " + duration}
                variant="ghost"
                onClick={() => navigate(2, index)}
              >
                <ToolIcon aria-hidden="true" />
                <span>{name.replaceAll("_", "_\u200b")}</span>
                <small>{duration}</small>
                <ActivityDisclosureIcon aria-hidden="true" />
              </UiButton>
            ))}
          </div>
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
