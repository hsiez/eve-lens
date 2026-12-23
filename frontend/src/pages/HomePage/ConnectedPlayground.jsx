import { invocation } from "../../../../src/cli-invocation.js";
import React, { useCallback, useState } from "react";
import { useEveAgent } from "eve/react";
import { activity, activeTurn, deliveries, turns } from "eve/events";
import {
  attachmentPreviewsByTurn,
  cacheSentAttachments,
} from "../../components/Playground/attachmentData";
import { Playground } from "../../components/Playground/Playground";
import { CopyButton } from "../../components/CopyButton/CopyButton";
import { IconButton } from "../../components/IconButton/IconButton";
import { TraceIcon } from "../../components/icons";

function loginHelp(query = "") {
  const provider = query
    .trim()
    .match(
      /^\/?login\s+(vercel|chatgpt|vercel-api-key|openai-api-key|anthropic-api-key)$/i,
    )?.[1]
    ?.toLowerCase();
  const command = invocation + " login" + (provider ? " " + provider : "");
  return (
    <>
      Run <code>{command}</code> in your project terminal, then retry.{" "}
      <CopyButton value={command} label="Copy command" iconOnly />
    </>
  );
}

export default function ConnectedPlayground({
  baseUrl,
  onStart,
  onNewChat,
  onOpenTrace,
  onOpenSessionTraces,
  onValidateAttachments,
  initialSession,
  onSessionChange,
  agentSelector,
  agentPath,
}) {
  const [sentAttachments, setSentAttachments] = useState(() => new Map());
  const agent = useEveAgent({
    baseUrl,
    ...(onSessionChange ? { onSessionChange } : {}),
    ...(initialSession ? { initialSession, resume: true } : {}),
  });
  const sessionId = agent.session?.sessionId ?? initialSession?.sessionId;
  const loadAttachment = useCallback(
    async ({ messageId, index }, signal) => {
      if (
        !sessionId ||
        !messageId.endsWith(":user") ||
        messageId.startsWith("optimistic:")
      )
        return;
      const deliveryId = messageId.slice(0, -":user".length);
      const response = await fetch(
        baseUrl +
          "/attachments/" +
          encodeURIComponent(sessionId) +
          "/" +
          encodeURIComponent(deliveryId) +
          "/" +
          index,
        { signal, mode: "same-origin", redirect: "error" },
      );
      if (response.ok) return response.arrayBuffer();
    },
    [baseUrl, sessionId],
  );
  const previewsByTurn = sentAttachments.size
    ? attachmentPreviewsByTurn(sentAttachments, deliveries(agent.view))
    : null;
  const observedTurns = turns(agent.view);
  const traceByTurn = new Map();
  if (onOpenTrace) {
    for (const turn of observedTurns)
      if (turn.status === "settled") traceByTurn.set(turn.turnId, null);
    for (const { type, data } of agent.events) {
      if (
        type === "turn.started" &&
        traceByTurn.has(data.turnId) &&
        /^[a-f0-9]{32}$/.test(data.trace?.traceId) &&
        (data.trace.traceFlags & 1) === 1
      )
        traceByTurn.set(data.turnId, data.trace);
    }
  }
  const messages = agent.messages.slice();
  for (let i = messages.length - 1; i >= 0; i--) {
    const message = messages[i];
    const turnId = message.metadata?.turnId;
    if (message.role === "user") {
      const attachmentPreviews =
        sentAttachments.get(message.id) ??
        (message.metadata?.status === "complete" &&
          message.id.startsWith("optimistic:") &&
          previewsByTurn?.get(turnId));
      if (attachmentPreviews) messages[i] = { ...message, attachmentPreviews };
      continue;
    }
    const trace = traceByTurn.get(turnId);
    if (!trace || message.role !== "assistant") continue;
    traceByTurn.delete(turnId);
    messages[i] = {
      ...message,
      executionAction: (
        <IconButton
          label="View trace"
          variant="ghost"
          size="small"
          onClick={() =>
            onOpenTrace(
              { traceId: trace.traceId, label: "Chat execution" },
              { spanId: trace.spanId },
            )
          }
        >
          <TraceIcon aria-hidden="true" />
        </IconButton>
      ),
    };
  }
  return (
    <Playground
      onValidateMessage={async (draft, signal) => {
        if (/^\s*\/login(?:\s|$)/i.test(draft)) return loginHelp(draft);
        if (sessionId) return;
        const response = await fetch(baseUrl + "/model-status", {
          method: "POST",
          signal,
          mode: "same-origin",
          redirect: "error",
        });
        if (response.ok && (await response.json()).needsLogin)
          return <>Model disconnected. {loginHelp()}</>;
      }}
      commands={{
        login: loginHelp,
        async load(signal) {
          const response = await fetch(baseUrl + "/capabilities", {
            method: "POST",
            signal,
            mode: "same-origin",
            redirect: "error",
          });
          if (!response.ok) throw new Error("Could not load capabilities.");
          return response.json();
        },
        new: onNewChat,
        traces:
          sessionId && onOpenSessionTraces
            ? () => onOpenSessionTraces(sessionId)
            : undefined,
        clear: sessionId ? agent.clear : undefined,
        compact: sessionId ? agent.compact : undefined,
      }}
      welcomeContext={agentSelector}
      conversationHeader={agentPath}
      sessionId={sessionId}
      onLoadAttachment={loadAttachment}
      onOpenSessionTraces={onOpenSessionTraces}
      sessionStarted={!!initialSession}
      turns={observedTurns}
      messages={messages}
      activity={activity(agent.view)}
      status={agent.status}
      error={agent.error}
      canCancel={!!activeTurn(agent.view)}
      onSend={async (message) => {
        onStart();
        if (!Array.isArray(message)) return agent.send(message);
        const delivery = await agent.send(message, {
          headers: { "x-eve-lens-preview": "attachment" },
        });
        if (delivery?.deliveryId)
          setSentAttachments((previous) =>
            cacheSentAttachments(previous, delivery.deliveryId, message),
          );
        return delivery;
      }}
      onValidateAttachments={
        onValidateAttachments
          ? (metadata, options) => {
              onStart();
              return onValidateAttachments(metadata, options);
            }
          : undefined
      }
      onRespond={agent.respond}
      onCancel={agent.cancel}
      onResume={agent.resume}
    />
  );
}
