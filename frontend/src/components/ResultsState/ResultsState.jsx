import React from "react";
import { Button } from "../Button/Button";
import { TraceEmptyState } from "../TraceEmptyState/TraceEmptyState";
import { Notice } from "../Notice/Notice";
import { LoadingState } from "../LoadingState/LoadingState";
export function ResultsState({
  state = "ready",
  error,
  onRetry,
  onOpenChat,
  retainingResults,
  children,
}) {
  if (state === "loading")
    return (
      <div aria-busy="true">
        {retainingResults || children ? (
          <span className="even-visually-hidden" role="status">
            Loading results…
          </span>
        ) : (
          <LoadingState label="Loading results…" appearance="table" />
        )}
        {children}
      </div>
    );
  if (state === "error")
    return (
      <Notice
        urgent={!retainingResults}
        variant={retainingResults ? "warning" : "blocked"}
        action={onRetry && <Button onClick={onRetry}>Retry</Button>}
      >
        {error || "Could not load results."}
        {retainingResults && " Showing previously loaded traces."}
      </Notice>
    );
  if (state === "empty")
    return (
      <TraceEmptyState
        action={onOpenChat && <Button onClick={onOpenChat}>Open chat</Button>}
      >
        <span>No recorded traces yet.</span>
        {onOpenChat && (
          <>
            <br />
            Send a message to run your agent and record a trace.
          </>
        )}
      </TraceEmptyState>
    );
  if (state === "no-matches")
    return <p role="status">No traces match these filters.</p>;
  return children;
}
