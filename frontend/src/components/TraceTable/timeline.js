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
  for (const trace of traces) {
    const startedAt = timestamp(trace.startedAt);
    const previous = rows.at(-1);
    const first = cursor;
    while (cursor < markers.length) {
      const observedAt = timestamp(markers[cursor].observedAt);
      const beforeTrace =
        direction === 1 ? observedAt <= startedAt : observedAt > startedAt;
      if (!beforeTrace) break;
      cursor++;
    }
    if (
      cursor > first &&
      previous &&
      Number.isFinite(timestamp(previous.trace.startedAt))
    ) {
      rows.push({
        kind: "reload",
        reload: markers[direction === 1 ? cursor - 1 : first],
        stripe: previous.stripe,
        nextStripe: stripe,
      });
    }
    rows.push({ kind: "trace", trace, stripe });
    stripe = stripe === "base" ? "alternate" : "base";
  }
  return rows;
}
