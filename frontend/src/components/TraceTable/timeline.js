function timestamp(value) {
  return value == null ? NaN : new Date(value).getTime();
}

function visibleReloads(traces, reloads) {
  if (traces.length < 2 || !reloads.length) return [];
  let oldest = Infinity;
  let newest = -Infinity;
  for (const trace of traces) {
    const time = timestamp(trace.startedAt);
    if (!Number.isFinite(time)) continue;
    oldest = Math.min(oldest, time);
    newest = Math.max(newest, time);
  }
  const seen = new Set();
  const markers = [];
  for (const reload of reloads) {
    if (reload.type !== "agent.reloaded" || !reload.id || seen.has(reload.id))
      continue;
    const time = timestamp(reload.observedAt);
    if (time > oldest && time <= newest) {
      seen.add(reload.id);
      markers.push({ reload, time });
    }
  }
  return markers;
}

export function traceTimeline(traces, reloads, sort) {
  const markers = visibleReloads(traces, reloads);
  const chronological = sort.key === "startedAt";
  const ascending = sort.direction === "ascending";
  if (chronological)
    markers.sort((a, b) => (ascending ? a.time - b.time : b.time - a.time));
  const rows = [];
  let cursor = 0;
  let stripe = "base";
  let previousTime = NaN;
  for (const trace of traces) {
    if (chronological && cursor < markers.length) {
      const time = timestamp(trace.startedAt);
      const first = cursor;
      while (
        cursor < markers.length &&
        (ascending ? markers[cursor].time <= time : markers[cursor].time > time)
      )
        cursor++;
      if (cursor > first && Number.isFinite(previousTime)) {
        rows.push({
          kind: "reload",
          reload: markers[ascending ? cursor - 1 : first].reload,
          stripe: rows.at(-1).stripe,
          nextStripe: stripe,
        });
      }
      previousTime = time;
    }
    rows.push({ kind: "trace", trace, stripe });
    stripe = stripe === "base" ? "alternate" : "base";
  }
  return { rows, hiddenReloads: !chronological && markers.length > 0 };
}
