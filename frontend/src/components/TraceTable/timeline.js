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
          .sort(
            (a, b) =>
              direction * (timestamp(a.observedAt) - timestamp(b.observedAt)),
          )
      : [];
  const rows = [];
  let cursor = 0;
  let stripe = "base";
  let previousStripe = stripe;
  function appendLatestReload(startedAt, nextStripe) {
    const first = cursor;
    while (
      cursor < markers.length &&
      (!Number.isFinite(startedAt) ||
        direction * (timestamp(markers[cursor].observedAt) - startedAt) <= 0)
    )
      cursor++;
    if (cursor === first) return;
    rows.push({
      kind: "reload",
      reload: markers[direction === 1 ? cursor - 1 : first],
      stripe: previousStripe,
      nextStripe,
    });
  }
  for (const trace of traces) {
    appendLatestReload(timestamp(trace.startedAt), stripe);
    rows.push({ kind: "trace", trace, stripe });
    previousStripe = stripe;
    stripe = stripe === "base" ? "alternate" : "base";
  }
  appendLatestReload(undefined, previousStripe);
  return rows;
}
