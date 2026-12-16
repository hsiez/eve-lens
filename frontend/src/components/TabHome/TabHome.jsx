import React, { useId } from "react";
import { TraceEmptyState } from "../TraceEmptyState/TraceEmptyState";
import { agentSetupUrl } from "../agentSetup";
import { Notice } from "../Notice/Notice";
import { Button } from "../Button/Button";
import { LoadingState } from "../LoadingState/LoadingState";
import { ChatIcon, NewChatIcon, TraceIcon } from "../icons";
import { classes } from "../presentation";
import { Timestamp } from "../Timestamp/Timestamp";
import "../components.css";

export function TabHome({
  onChoose,
  agents = [],
  sessions = [],
  sessionsLoading = false,
  workspaceLoading = false,
  sessionsError,
  sessionIconSize = "compact",
  label,
  now,
  className,
  ...props
}) {
  const id = useId();
  const labelledBy = (part) => `${label ? `${id}-context ` : ""}${id}-${part}`;
  const unavailable = !agents.length && !workspaceLoading;
  const chatDisabled = !onChoose || !agents.length || workspaceLoading;
  function openChat() {
    if (agents.length === 1) onChoose("playground", { agentId: agents[0].id });
    else onChoose("playground");
  }
  const visibleSessions = sessions
    .filter((session) => agents.some((agent) => agent.id === session.agentId))
    .slice(0, 5);
  return (
    <section
      aria-labelledby={labelledBy("heading")}
      {...props}
      data-session-icon-size={sessionIconSize}
      className={classes("even-tab-home", className)}
    >
      {label && (
        <span id={`${id}-context`} className="even-visually-hidden">
          {label}
        </span>
      )}
      <div className="even-tab-home-content">
        <span id={`${id}-heading`} className="even-visually-hidden">
          New tab
        </span>
        <div className="even-tab-home-start">
          <div className="even-tab-home-choices">
            <Button
              className="even-tab-home-choice"
              disabled={!onChoose || workspaceLoading}
              onClick={() => onChoose("traces")}
            >
              <TraceIcon aria-hidden="true" />
              <strong>Open traces dashboard</strong>
            </Button>
            <div className={unavailable ? "even-chat-unavailable" : undefined}>
              <Button
                className="even-tab-home-choice"
                aria-describedby={unavailable ? id + "-reason" : undefined}
                disabled={chatDisabled}
                onClick={openChat}
              >
                <NewChatIcon aria-hidden="true" focusable="false" />
                <strong>New Chat</strong>
              </Button>
              {unavailable && (
                <div className="even-chat-help">
                  <span id={id + "-reason"}>No agents in workspace.</span>
                  <a
                    href={agentSetupUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Set up an agent <span aria-hidden="true">↗</span>
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
        {!unavailable && (
          <section
            aria-labelledby={labelledBy("sessions")}
            aria-busy={workspaceLoading || sessionsLoading || undefined}
          >
            <h3 id={`${id}-sessions`}>Recent sessions</h3>
            {workspaceLoading ? (
              <LoadingState appearance="rows" label="Loading workspace…" />
            ) : sessionsLoading && !visibleSessions.length ? (
              <LoadingState appearance="rows" label="Loading sessions…" />
            ) : null}
            {sessionsError && (
              <Notice variant="inline" urgent>
                {sessionsError}
              </Notice>
            )}
            {!workspaceLoading &&
              !sessionsLoading &&
              !sessionsError &&
              !visibleSessions.length && (
                <TraceEmptyState
                  action={
                    <Button disabled={chatDisabled} onClick={openChat}>
                      Open chat
                    </Button>
                  }
                >
                  No sessions yet
                </TraceEmptyState>
              )}
            <ul className="even-tab-home-sessions">
              {visibleSessions.map((session) => (
                <li key={`${session.agentId}:${session.id}`}>
                  <Button
                    variant="ghost"
                    className="even-tab-home-session"
                    data-session-id={session.id}
                    disabled={!onChoose}
                    onClick={() =>
                      onChoose("playground", {
                        agentId: session.agentId,
                        sessionId: session.id,
                      })
                    }
                  >
                    <ChatIcon aria-hidden="true" />
                    <strong>{session.title ?? "Untitled chat"}</strong>{" "}
                    <span>
                      {agents.find((agent) => agent.id === session.agentId)
                        ?.name ?? session.agentId}
                      {" · "}
                      {session.lastActivityAt ? (
                        <Timestamp
                          value={session.lastActivityAt}
                          format="relative"
                          interactive={false}
                          now={now}
                        />
                      ) : (
                        "Activity unavailable"
                      )}
                    </span>
                  </Button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </section>
  );
}
