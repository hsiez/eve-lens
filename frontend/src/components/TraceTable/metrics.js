const countFormat = new Intl.NumberFormat();
const costFormat = new Intl.NumberFormat(undefined, {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 100,
});
const labels = {
  inputTokens: "Input tokens",
  outputTokens: "Output tokens",
  costUsd: "Cost",
  stepCount: "Recorded steps",
};

export function metricValue(trace, field) {
  const value = trace[field];
  const recorded = trace.usageCoverage?.[field];
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value < 0 ||
    recorded === 0
  )
    return { text: "—", label: `${labels[field]} not recorded` };
  const partial = recorded !== undefined && recorded < trace.stepCount;
  const isCost = field === "costUsd";
  const text = (isCost ? costFormat : countFormat).format(value);
  const label = `${labels[field]}: ${text}${partial ? `, partial total from ${recorded} of ${trace.stepCount} recorded steps` : ""}`;
  return {
    text: `${text}${partial ? "+" : ""}`,
    label,
    detail: partial && !isCost ? label : undefined,
  };
}

export function traceAgentName(trace) {
  return (
    trace.primaryAgentName ||
    trace.agentId ||
    trace.agentNames?.join(", ") ||
    "Unknown agent"
  );
}
