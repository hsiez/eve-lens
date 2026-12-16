import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { parseTraceQuery } from "../../search/traceSearch";

const empty = {
  results: [],
  total: 0,
  nextCursor: null,
  reloads: [],
  loading: false,
};

const noAgents = [];

export function useTraceData(source, { agentId, agents = noAgents, query }) {
  const [version, setVersion] = useState(0);
  const [state, setState] = useState(empty);
  const actions = useRef({});
  const [metadata, setMetadata] = useState(() => ({
    source,
    agents: new Map(),
  }));
  const resource = JSON.stringify([agentId, query]);
  const key = JSON.stringify([resource, version]);
  const request = useMemo(
    () => ({ source, agentId, query, version }),
    [source, agentId, query, version],
  );
  const compatible = state.source === source && state.resource === resource;
  const retained = useEffectEvent(() => ({ compatible, state }));
  const valid = !!source && !parseTraceQuery(query).error;
  useEffect(() => {
    actions.current = {};
    if (!valid) return;
    const previous = retained();
    const reloadAgents = agentId
      ? [agents.find((agent) => agent.id === agentId) ?? { id: agentId }]
      : agents;
    let alive = true;
    let busy = false;
    const controller = new AbortController();
    const { signal } = controller;

    let current = {
      ...(previous.compatible ? previous.state : empty),
      key,
      request,
      resource,
      source,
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
                    result.trace.traceId,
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
    async function loadReloads() {
      if (!source.reloads || !reloadAgents.length) return;
      const results = await Promise.allSettled(
        reloadAgents.map(async ({ id }) =>
          source.reloads({ agentId: id, signal }),
        ),
      );
      if (!alive) return;
      const reloads = results.flatMap((result, index) => {
        const agent = reloadAgents[index];
        if (result.status === "rejected")
          return current.reloads.filter(
            (reload) => reload.agentId === agent.id,
          );
        return (result.value?.reloads ?? []).map((reload) => ({
          ...reload,
          agentId: agent.id,
          agentName: agent.name ?? agent.id,
        }));
      });
      publish({ ...current, reloads });
    }
    function loadInitial() {
      void load();
      void loadReloads();
    }
    actions.current.loadMore = () =>
      current.nextCursor && load(current.nextCursor, true);

    const timer =
      query && !previous.compatible ? setTimeout(loadInitial, 200) : undefined;
    if (timer === undefined) loadInitial();
    return () => {
      alive = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [source, key, agentId, agents, query, resource, valid, request]);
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
          loading: valid,
        };
  return {
    ...visible,
    suggestions:
      metadata.source === source ? metadata.agents.get(agentId) : undefined,
    refresh: () => setVersion((value) => value + 1),
    loadMore: () => actions.current.loadMore?.(),
  };
}

export function useTraceDetail(source, agentId, traceId) {
  const [version, setVersion] = useState(0);
  const [state, setState] = useState({});
  const key = JSON.stringify([agentId, traceId, version]);
  const request = useMemo(
    () => ({ source, agentId, traceId, version }),
    [source, agentId, traceId, version],
  );
  if (state.request && state.request !== request) setState({});
  useEffect(() => {
    if (!source || !traceId) return;
    let alive = true;
    const controller = new AbortController();
    source.trace({ agentId, traceId, signal: controller.signal }).then(
      (trace) => {
        if (alive) setState({ key, request, source, trace });
      },
      (error) => {
        if (alive && error.name !== "AbortError")
          setState({
            key,
            request,
            source,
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
  }, [source, key, agentId, traceId, request]);
  return {
    ...(state.request === request && source && traceId
      ? state
      : { loading: !!source && !!traceId }),
    refresh: () => setVersion((value) => value + 1),
  };
}
