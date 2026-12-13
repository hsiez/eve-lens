function timestamp(value) {
  return value == null ? NaN : new Date(value).getTime();
}

export function traceTimeline(traces, reloads, sort) {
  const direction = sort.direction === "ascending" ? 1 : -1;
  const seen = new Set();
  const markers =
    sort.key === "startedAt"
      ? reloads
          .filter((item) => {
            if (
              item.type !== "agent.reloaded" ||
              !item.id ||
              seen.has(item.id) ||
              !Number.isFinite(timestamp(item.observedAt))
            )
              return false;
            seen.add(item.id);
            return true;
          })
          .slice()
          .sort(
            (a, b) =>
              direction * (timestamp(a.observedAt) - timestamp(b.observedAt)),
          )
      : [];
  const rows = [];
  let cursor = 0;
  let stripe = "base";
  let previousStripe = stripe;
  function appendMarker(nextStripe) {
    rows.push({
      kind: "reload",
      reload: markers[cursor++],
      stripe: previousStripe,
      nextStripe,
    });
    previousStripe = nextStripe;
  }
  for (const trace of traces) {
    const startedAt = timestamp(trace.startedAt);
    while (
      cursor < markers.length &&
      (!Number.isFinite(startedAt) ||
        direction * (timestamp(markers[cursor].observedAt) - startedAt) <= 0)
    )
      appendMarker(stripe);
    rows.push({ kind: "trace", trace, stripe });
    previousStripe = stripe;
    stripe = stripe === "base" ? "alternate" : "base";
  }
  while (cursor < markers.length) appendMarker(previousStripe);
  return rows;
}
