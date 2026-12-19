import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { traceKey } from "../../search/traceKey";
import { flushSync } from "react-dom";
import { parseTraceQuery } from "../../search/traceSearch";

const empty = {
  results: [],
  total: 0,
  nextCursor: null,

  loading: false,
};

const noAgents = [];

export function useSearchDraft(committed, commit, active, remote) {
  const [draft, setDraft] = useState();
  const pending = !!draft && draft.base === committed;
  const query = pending ? draft.value : committed;
  if (draft && !pending) setDraft(undefined);
  const flush = useEffectEvent(() => commit(query));
  useEffect(() => {
    if (!pending) return;
    if (!active) {
      flush();
      return;
    }
    const timer = setTimeout(() => flush(), 200);
    const hide = () => {
      clearTimeout(timer);
      flushSync(() => flush());
    };
    window.addEventListener("pagehide", hide);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pagehide", hide);
    };
  }, [pending, active, query]);
  function submit(value) {
    setDraft(undefined);
    if (value !== committed) commit(value);
  }
  function change(value) {
    if (
      !remote ||
      !value ||
      value === committed ||
      parseTraceQuery(value).error
    )
      submit(value);
    else setDraft({ base: committed, value });
  }
  return { query, pending, change, submit };
}

function useReloads(source, agentId, agents, version) {
  const [state, setState] = useState({});
  useEffect(() => {
    if (!source?.reloads) return;
    const targets = agentId
      ? [agents.find((agent) => agent.id === agentId) ?? { id: agentId }]
      : agents;
    if (!targets.length) return;
    const controller = new AbortController();
    const { signal } = controller;
    Promise.allSettled(
      targets.map(async ({ id }) => source.reloads({ agentId: id, signal })),
    ).then((results) => {
      if (signal.aborted) return;
      setState((previous) => {
        const retained =
          previous.source === source && previous.agentId === agentId
            ? previous.items
            : [];
        const items = results.flatMap((result, index) => {
          const agent = targets[index];
          if (result.status === "rejected")
            return retained.filter((item) => item.agentId === agent.id);
          return (result.value?.reloads ?? []).map((item) => ({
            ...item,
            agentId: agent.id,
            agentName: agent.name ?? agent.id,
          }));
        });
        return { source, agentId, items };
      });
    });
    return () => controller.abort();
  }, [source, agentId, agents, version]);
  return state.source === source && state.agentId === agentId
    ? state.items
    : [];
}

export function useTraceData(source, { agentId, agents = noAgents, query }) {
  const [version, setVersion] = useState(0);
  const [state, setState] = useState(empty);
  const actions = useRef({});
  const [metadata, setMetadata] = useState(() => ({
    source,
    agents: new Map(),
  }));
  const reloads = useReloads(source, agentId, agents, version);
  const request = useMemo(
    () => ({ source, agentId, query, version }),
    [source, agentId, query, version],
  );
  const sameAgent =
    state.request?.source === source && state.request?.agentId === agentId;
  const compatible = sameAgent && state.request?.query === query;
  const retained = useEffectEvent(() => ({ compatible, state }));
  const valid = !!source && !parseTraceQuery(query).error;
  useEffect(() => {
    const { source, agentId, query } = request;
    actions.current = {};
    if (!valid) return;
    const previous = retained();
    let alive = true;
    let busy = false;
    const controller = new AbortController();
    const { signal } = controller;

    let current = {
      ...(previous.compatible ? previous.state : empty),
      request,
      loading: true,
      error: undefined,
      notice: undefined,
      pageError: undefined,
    };
    const publish = (next) => {
      current = next;
      if (alive) setState(next);
    };
    async function load(cursor, append = false, notice) {
      if (!alive || busy) return;
      busy = true;
      if (append || notice)
        publish({
          ...current,
          loading: true,
          loadingMore: append,
          error: undefined,
          pageError: undefined,
          notice: undefined,
        });
      try {
        const response = await source.search({
          query,
          agentId,
          cursor,
          signal,
        });
        if (!alive) return;
        const results = response.results.map(({ trace, matches, ...rest }) => ({
          ...rest,
          trace: {
            ...trace,
            contentCaptured:
              trace.contentAvailability === "not-recorded"
                ? false
                : trace.contentAvailability === "captured"
                  ? true
                  : trace.contentCaptured,
          },
          matches: matches.map((match) => ({ ...match, text: match.excerpt })),
        }));
        setMetadata((previous) => {
          const agents = new Map(
            previous.source === source ? previous.agents : [],
          );
          const known = agents.get(agentId) ?? {
            tools: [],
            agents: [],
          };
          agents.set(agentId, {
            tools: [
              ...new Set([
                ...known.tools,
                ...results.flatMap(({ trace }) => trace.toolNames ?? []),
              ]),
            ],
            agents: [
              ...new Set([
                ...known.agents,
                ...results.flatMap(({ trace }) => [
                  trace.agentId,
                  ...(trace.agentNames ?? []),
                ]),
              ]),
            ],
          });
          return { source, agents };
        });
        publish({
          ...current,
          ...response,
          results: append
            ? [
                ...new Map(
                  [...current.results, ...results].map((result) => [
                    traceKey(result.trace),
                    result,
                  ]),
                ).values(),
              ]
            : results,
          loading: false,
          loadingMore: false,
          error: undefined,
          notice,
        });
      } catch (error) {
        if (!alive || error.name === "AbortError") return;
        if (error.status === 409 && append) {
          busy = false;
          await load(
            undefined,
            false,
            "Trace data changed. Results were refreshed.",
          );
          return;
        }
        publish({
          ...current,
          loading: false,
          loadingMore: false,
          error: append ? undefined : error.message || "Could not load traces.",
          pageError: append
            ? error.message || "Could not load more traces."
            : undefined,
        });
      } finally {
        busy = false;
      }
    }
    actions.current.loadMore = () =>
      current.nextCursor && load(current.nextCursor, true);

    void load();
    return () => {
      alive = false;
      controller.abort();
    };
  }, [valid, request]);
  const updating = !!(
    valid &&
    sameAgent &&
    !compatible &&
    query &&
    state.results.length
  );
  const visible =
    valid && compatible
      ? {
          ...state,
          loading: state.request !== request || state.loading,
          error: state.request === request ? state.error : undefined,
          pageError: state.request === request ? state.pageError : undefined,
          notice: state.request === request ? state.notice : undefined,
        }
      : {
          ...empty,
          results: updating ? state.results : [],
          nextCursor: updating ? state.nextCursor : null,
          loading: valid,
        };
  return {
    ...visible,
    reloads,
    updating,
    suggestions:
      metadata.source === source ? metadata.agents.get(agentId) : undefined,
    refresh: () => setVersion((value) => value + 1),
    loadMore: () => actions.current.loadMore?.(),
  };
}

export function useTraceDetail(source, agentId, traceId) {
  const [version, setVersion] = useState(0);
  const [state, setState] = useState({});

  const request = useMemo(
    () => ({ source, agentId, traceId, version }),
    [source, agentId, traceId, version],
  );
  if (state.request && state.request !== request) setState({});
  useEffect(() => {
    const { source, agentId, traceId } = request;
    if (!source || !traceId) return;
    let alive = true;
    const controller = new AbortController();
    source.trace({ agentId, traceId, signal: controller.signal }).then(
      (trace) => {
        if (alive) setState({ request, trace });
      },
      (error) => {
        if (alive && error.name !== "AbortError")
          setState({
            request,
            unavailable: error.status === 404,
            error:
              error.status === 404
                ? "Trace no longer available"
                : error.message || "Could not load this trace.",
          });
      },
    );
    return () => {
      alive = false;
      controller.abort();
    };
  }, [request]);
  return {
    ...(state.request === request && source && traceId
      ? state
      : { loading: !!source && !!traceId }),
    refresh: () => setVersion((value) => value + 1),
  };
}
