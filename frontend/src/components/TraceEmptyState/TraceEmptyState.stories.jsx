import React, { useState } from "react";
import { Button } from "../Button/Button";
import { TraceEmptyState } from "./TraceEmptyState";
export default {
  title: "Workbench/TraceEmptyState",
  component: TraceEmptyState,
};
export const NoRecords = { args: { children: "No recorded traces yet." } };
export const Missing = {
  render: function Example() {
    const [missing, setMissing] = useState(true);
    return missing ? (
      <TraceEmptyState
        urgent
        action={<Button onClick={() => setMissing(false)}>Dashboard</Button>}
      >
        Trace no longer available
      </TraceEmptyState>
    ) : (
      <TraceEmptyState>No recorded traces yet.</TraceEmptyState>
    );
  },
};
