import React, { useCallback, useId, useRef, useState } from "react";
import { Toolbar } from "@base-ui/react/toolbar";
import { Button } from "../../components/Button/Button";
import { IconButton } from "../../components/IconButton/IconButton";
import { InspectorPanel } from "../../components/InspectorPanel/InspectorPanel";
import { Notice } from "../../components/Notice/Notice";
import { ResizeHandle } from "../../components/ResizeHandle/ResizeHandle";
import { ResultsState } from "../../components/ResultsState/ResultsState";
import { TraceSearch } from "../../components/TraceSearch/TraceSearch";
import { traceKey } from "../../search/traceKey";
import { TraceTable } from "../../components/TraceTable/TraceTable";
import { TraceToolbar } from "../../components/TraceToolbar/TraceToolbar";
import { TraceViewer } from "../../components/TraceViewer/TraceViewer";
import { WorkbenchTabs } from "../../components/WorkbenchTabs/WorkbenchTabs";
import "./HomePage.css";
import {
  parseTraceQuery,
  searchTraces,
  searchSuggestions,
  removeQueryToken,
} from "../../search/traceSearch";
import { CloseIcon, ExpandTraceIcon } from "../../components/icons";
import { useSearchDraft, useTraceData, useTraceDetail } from "./useTraceData";
import {
  paneMeasurements,
  previewPaneSize,
} from "../../components/ResizeHandle/paneSizing";

const startedAt = (trace) =>
  trace.startedAt == null ? NaN : Date.parse(trace.startedAt);

function measureDrawer(handle) {
  const root = handle.closest(".eve-lens-home-explorer");
  return paneMeasurements(
    root,
    root.querySelector(".eve-lens-home-trace-drawer"),
    root.querySelector(".eve-lens-home-results"),
  );
}

const noAgents = [];

export function TraceExplorer({
  agents = noAgents,
  traces: suppliedTraces = [],
  loading: suppliedLoading = false,
  error: suppliedError,
  onRefresh: suppliedRefresh,
  refreshing = false,
  initialQuery = "",
  controlledQuery,
  onQueryChange,
  agentId = "",
  dataSource,
  active,
  preloadOnly = false,
  tabId,
  onOpenChat,
  onOpenTrace,
}) {
  const [localQuery, setLocalQuery] = useState(initialQuery);
  const committed = controlledQuery ?? localQuery;
  const setQuery =
    controlledQuery === undefined ? setLocalQuery : onQueryChange;
  const { query, pending, change, submit } = useSearchDraft(
    committed,
    setQuery,
    active,
    !!dataSource,
  );
  const [recentQueries, setRecentQueries] = useState([]);
  const [searchPopup, setSearchPopup] = useState("closed");
  const searchInput = useRef(null);
  const [columnWidths, setColumnWidths] = useState({});
  const [selection, setSelection] = useState();
  const [previewLocation, setPreviewLocation] = useState();
  const [drawerWidth, setDrawerWidth] = useState();
  const [outlineWidth, setOutlineWidth] = useState();
  const pageErrorId = useId();
  const drawerId = useId();
  const previewDrawer = useCallback(
    (value, { element, reason }) => {
      previewPaneSize(
        element.closest(".eve-lens-home-explorer"),
        "--trace-drawer-width",
        reason === "cancel" ? drawerWidth : value,
      );
    },
    [drawerWidth],
  );
  const [focusInspector, setFocusInspector] = useState(false);
  const operationRef = useRef(null);
  const focusOnClose = useRef(null);
  const scroll = useRef({ top: 0, left: 0, tableTop: 0 });
  if (!active && focusInspector) setFocusInspector(false);
  if (!active && searchPopup !== "closed") setSearchPopup("closed");
  const attachView = useCallback((node) => {
    if (node) node.scrollTop = scroll.current.top;
  }, []);
  const attachTable = useCallback((node) => {
    if (node) {
      node.scrollLeft = scroll.current.left;
      node.scrollTop = scroll.current.tableTop;
    }
  }, []);
  const remote = useTraceData(dataSource, {
    agentId,
    agents,
    query: committed,
  });
  const updating = pending || remote.updating;
  const visible = active && !preloadOnly;
  const traces = !visible
    ? []
    : dataSource
      ? remote.results.map((result) => result.trace)
      : suppliedTraces;
  const loading = suppliedLoading || (!!dataSource && remote.loading);
  const error = suppliedError || (!pending && dataSource && remote.error);
  const onRefresh = dataSource ? remote.refresh : suppliedRefresh;
  const activeAgent = visible && agents.find((agent) => agent.id === agentId);
  const scope =
    !dataSource && activeAgent
      ? traces.filter((trace) => trace.agentId === activeAgent.id)
      : traces;
  const normalizedQuery = query.trim();
  const parsed = visible ? parseTraceQuery(query) : {};
  const uncaptured =
    normalizedQuery && !parsed.error
      ? scope.filter((trace) => trace.contentCaptured === false).length
      : 0;
  const searchResults = !visible
    ? []
    : dataSource
      ? remote.results
      : searchTraces(scope, parsed);
  const filtered = dataSource
    ? traces
    : searchResults.map((result) => result.trace);
  if (!dataSource)
    filtered.sort((a, b) => {
      const left = startedAt(a),
        right = startedAt(b);

      if (!Number.isFinite(left)) return Number.isFinite(right) ? 1 : 0;
      if (!Number.isFinite(right)) return -1;
      return right - left;
    });
  const oldestLoaded = Date.parse(filtered.at(-1)?.startedAt);
  const reloads =
    remote.nextCursor && Number.isFinite(oldestLoaded)
      ? remote.reloads.filter(
          (reload) => Date.parse(reload.observedAt) >= oldestLoaded,
        )
      : remote.reloads;
  const selectedSummary =
    selection &&
    (!error || dataSource) &&
    (filtered.find((trace) => traceKey(trace) === selection?.key) ??
      (dataSource || !visible ? selection?.summary : undefined));
  const detail = useTraceDetail(
    dataSource,
    selectedSummary?.agentId ?? agentId,
    selectedSummary?.traceId,
  );
  const selected =
    selectedSummary &&
    (dataSource
      ? { ...selectedSummary, spans: detail.trace?.spans ?? [] }
      : selectedSummary);
  const attachContent = useCallback(
    (node) => {
      if (node && !selected?.traceId && focusOnClose.current) {
        focusOnClose.current.focus({ preventScroll: true });
        focusOnClose.current = null;
      }
    },
    [selected?.traceId],
  );
  function closeDrawer() {
    focusOnClose.current = operationRef.current;
    setSelection(undefined);
  }
  function refreshResults() {
    closeDrawer();
    onRefresh();
  }
  const refreshAction = detail.unavailable && onRefresh && (
    <Button variant="ghost" size="compact" onClick={refreshResults}>
      Refresh
    </Button>
  );
  if (
    visible &&
    !dataSource &&
    selection &&
    (error || !traces.some((trace) => traceKey(trace) === selection.key))
  ) {
    setSelection(undefined);
  }
  function changeQuery(nextQuery) {
    if (searchPopup === "browse") setSearchPopup("open");
    setPreviewLocation(undefined);
    setSelection(undefined);
    change(nextQuery);
  }
  if (preloadOnly) return null;
  if (!active) return <WorkbenchTabs.Panel value={tabId} />;
  const state = updating
    ? "loading"
    : error
      ? "error"
      : loading
        ? "loading"
        : filtered.length
          ? "ready"
          : normalizedQuery
            ? "no-matches"
            : "empty";
  const searching =
    updating ||
    (state === "loading" &&
      normalizedQuery &&
      !parsed.error &&
      !filtered.length);
  const emptyMessage =
    searching && !filtered.length ? (
      "Searching traces…"
    ) : state === "no-matches" ? (
      <>
        <strong>No matching traces</strong>
        <span>
          <Button
            variant="ghost"
            className="eve-lens-message-action"
            onClick={() => {
              searchInput.current?.focus();
              setSearchPopup("browse");
            }}
          >
            Try a different search
          </Button>{" "}
          or{" "}
          <Button
            variant="ghost"
            className="eve-lens-message-action"
            aria-label="Clear filters"
            onClick={() => {
              searchInput.current?.focus();
              changeQuery("");
              setSearchPopup("closed");
            }}
          >
            clear filters
          </Button>
        </span>
      </>
    ) : undefined;
  const searchCatalog = {
    tools: remote.suggestions?.tools,
    agents: [
      ...(activeAgent
        ? [activeAgent.id, activeAgent.name]
        : agents.flatMap((agent) => [agent.id, agent.name])),
      ...(remote.suggestions?.agents ?? []),
    ].filter(Boolean),
  };
  const browsingSuggestions = searchPopup === "browse";
  const suggestions = browsingSuggestions
    ? [
        ...searchSuggestions("tool:", traces, searchCatalog),
        ...searchSuggestions("agent:", traces, searchCatalog),
      ].slice(0, 8)
    : searchSuggestions(query, traces, searchCatalog);
  return (
    <WorkbenchTabs.Panel value={tabId}>
      <header className="eve-lens-home-header eve-lens-home-control-area">
        <h1 className="eve-lens-trace-title">Workspace traces</h1>
      </header>
      <div
        className="eve-lens-home-explorer"
        ref={attachView}
        onScroll={(event) => {
          scroll.current.top = event.currentTarget.scrollTop;
        }}
        data-drawer-open={!!selected || undefined}
        style={
          drawerWidth === undefined
            ? undefined
            : { "--trace-drawer-width": `${drawerWidth}px` }
        }
      >
        <div className="eve-lens-home-explorer-content" ref={attachContent}>
          <div className="eve-lens-home-control-area">
            <div className="eve-lens-home-controls">
              <TraceToolbar
                searchControl={
                  <TraceSearch
                    value={query}
                    tokens={parsed.tokens}
                    onRemoveToken={(token) =>
                      changeQuery(removeQueryToken(query, token))
                    }
                    onValueChange={changeQuery}
                    onCommit={(value) => {
                      submit(value);
                      if (value.trim() && !parseTraceQuery(value).error)
                        setRecentQueries((previous) =>
                          [
                            value,
                            ...previous.filter((item) => item !== value),
                          ].slice(0, 3),
                        );
                    }}
                    recentQueries={
                      browsingSuggestions
                        ? recentQueries.filter((recent) => recent !== query)
                        : recentQueries
                    }
                    suggestions={
                      browsingSuggestions && !suggestions.length
                        ? searchSuggestions("", traces, searchCatalog)
                        : suggestions
                    }
                    open={searchPopup !== "closed"}
                    onOpenChange={(open) =>
                      setSearchPopup(open ? "open" : "closed")
                    }
                    inputProps={{ ref: searchInput }}
                    error={parsed.error}
                  />
                }
                onRefresh={onRefresh}
                refreshing={
                  refreshing ||
                  updating ||
                  (dataSource &&
                    remote.loading &&
                    !remote.loadingMore &&
                    filtered.length > 0)
                }
              />
            </div>
          </div>
          <section
            className="eve-lens-home-results"
            aria-label="Trace explorer"
          >
            {!parsed.error && !error && (
              <p className="eve-lens-home-results-status" role="status">
                {searching ? (
                  "Searching traces…"
                ) : (
                  <>
                    {filtered.length}{" "}
                    {filtered.length === 1 ? "trace" : "traces"}
                    {dataSource && ` loaded of ${remote.total}`}
                    {" · "}
                    {activeAgent?.name ?? activeAgent?.id ?? "All agents"}
                  </>
                )}
              </p>
            )}
            {state === "ready" && uncaptured > 0 && (
              <Notice.Banner
                key={JSON.stringify([query, uncaptured])}
                role="note"
                variant="warning"
              >
                {uncaptured} {uncaptured === 1 ? "trace has" : "traces have"} no
                captured content. Metadata is still searchable.
              </Notice.Banner>
            )}
            {!pending && dataSource && remote.coverage?.complete === false && (
              <Notice.Banner
                key={JSON.stringify([
                  query,
                  remote.coverage.skippedTraces,
                  remote.coverage.unreadableSegments,
                ])}
                variant="warning"
              >
                Search results may be incomplete. Skipped traces:{" "}
                {remote.coverage.skippedTraces}. Unreadable segments:{" "}
                {remote.coverage.unreadableSegments}.
              </Notice.Banner>
            )}
            {!pending && dataSource && remote.notice && (
              <Notice.Banner key={remote.notice}>{remote.notice}</Notice.Banner>
            )}
            <ResultsState
              state={
                emptyMessage || (parsed.error && !error && !loading)
                  ? "ready"
                  : state
              }
              error={error}
              onOpenChat={onOpenChat}
              onRetry={onRefresh}
              retainingResults={!!dataSource && filtered.length > 0}
            />

            {!parsed.error &&
              (!error || dataSource) &&
              (filtered.length > 0 || emptyMessage) && (
                <TraceTable
                  appearance="quiet"
                  density="compact"
                  typography="mono"
                  scrollRef={attachTable}
                  onScroll={(event) => {
                    if (event.target === event.currentTarget) {
                      scroll.current.left = event.currentTarget.scrollLeft;
                      scroll.current.tableTop = event.currentTarget.scrollTop;
                    }
                  }}
                  updating={updating}
                  traces={filtered}
                  reloads={emptyMessage ? [] : reloads}
                  emptyMessage={emptyMessage}
                  columnWidths={columnWidths}
                  onColumnWidthsChange={setColumnWidths}
                  selectedTrace={selected}
                  selectedOperationRef={operationRef}
                  onSelectTrace={(summary) => {
                    setFocusInspector(true);
                    const key = traceKey(summary);
                    if (selection?.key !== key) {
                      const matches = searchResults.find(
                        (result) => result.trace === summary,
                      )?.matches;
                      setPreviewLocation({
                        spanId: matches?.find((match) => match.spanId)?.spanId,
                      });
                      setSelection({ key, summary });
                    }
                  }}
                />
              )}
            {dataSource && remote.nextCursor && !error && (
              <footer
                className="eve-lens-home-results-pagination"
                inert={updating}
              >
                {remote.pageError ? (
                  <Notice
                    variant="inline"
                    action={
                      <Button
                        aria-describedby={pageErrorId}
                        pending={updating || remote.loading}
                        onClick={remote.loadMore}
                      >
                        Retry
                      </Button>
                    }
                  >
                    <span id={pageErrorId}>{remote.pageError}</span>
                  </Notice>
                ) : (
                  <Button
                    size="compact"
                    pending={updating || remote.loading}
                    onClick={remote.loadMore}
                  >
                    {remote.loadingMore ? "Loading more traces…" : "Load more"}
                  </Button>
                )}
              </footer>
            )}
          </section>
        </div>
        <InspectorPanel
          id={drawerId}
          open={!!selected}
          className="eve-lens-home-trace-drawer"
          label="Trace inspector"
          aria-description={selected?.label}
          autoFocus={focusInspector}
          returnFocusRef={operationRef}
          onClose={closeDrawer}
        >
          <InspectorPanel.Body className="eve-lens-home-trace-drawer-body">
            {detail.unavailable && (
              <IconButton
                className="eve-lens-home-missing-close"
                label="Close drawer"
                size="compact"
                variant="ghost"
                onClick={closeDrawer}
              >
                <CloseIcon aria-hidden="true" />
              </IconButton>
            )}
            {selected && (
              <TraceViewer
                key={selection.key}
                className="eve-lens-home-trace-drawer-viewer"
                trace={selected}
                resizable
                outlineWidth={outlineWidth}
                onOutlineWidthChange={setOutlineWidth}
                initialActivationId={previewLocation?.activationId}
                defaultSelectedSpanId={previewLocation?.spanId}
                onLocationChange={setPreviewLocation}
                loading={detail.loading}
                error={detail.error}
                unavailable={detail.unavailable}
                errorAction={
                  refreshAction || (
                    <>
                      <Button onClick={detail.refresh}>Retry</Button>
                      <Button variant="ghost" onClick={closeDrawer}>
                        Close drawer
                      </Button>
                    </>
                  )
                }
                header={
                  <header className="eve-lens-home-trace-drawer-header">
                    <TraceViewer.Breadcrumbs />
                    <Toolbar.Root
                      className="eve-lens-home-trace-drawer-actions"
                      aria-label="Trace panel actions"
                    >
                      <Toolbar.Button
                        disabled={detail.loading}
                        render={
                          <IconButton
                            label="Open in tab"
                            tooltip="Open tab"
                            variant="ghost"
                            size="compact"
                            pending={detail.loading}
                          />
                        }
                        onClick={() =>
                          onOpenTrace(
                            selectedSummary,
                            previewLocation ?? {},
                            dataSource ? detail.trace : selected,
                          )
                        }
                      >
                        <ExpandTraceIcon
                          className="eve-lens-home-trace-expand-icon"
                          aria-hidden="true"
                          focusable="false"
                        />
                      </Toolbar.Button>
                      <Toolbar.Button
                        render={
                          <IconButton
                            label="Close trace inspector"
                            tooltip="Close drawer"
                            variant="ghost"
                            size="compact"
                          />
                        }
                        onClick={closeDrawer}
                      >
                        <CloseIcon aria-hidden="true" focusable="false" />
                      </Toolbar.Button>
                    </Toolbar.Root>
                  </header>
                }
              >
                <TraceViewer.Path />
                <TraceViewer.ResizeHandle />
                <TraceViewer.Raw />
              </TraceViewer>
            )}
          </InspectorPanel.Body>
        </InspectorPanel>
        {selected && (
          <ResizeHandle
            className="eve-lens-home-drawer-resizer"
            aria-label="Resize trace drawer"
            aria-controls={drawerId}
            edge="start"
            measure={measureDrawer}
            onValueChange={previewDrawer}
            onValueCommit={(value) => setDrawerWidth(value)}
          />
        )}
      </div>
    </WorkbenchTabs.Panel>
  );
}
