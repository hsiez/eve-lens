import React, { useState } from "react";
import { TraceSearch } from "./TraceSearch";
import { parseTraceQuery, removeQueryToken } from "../../search/traceSearch";
const suggestions = [
  { query: "tool:read_logs tool.status:error" },
  { query: "tool:read_logs has:error" },
  { query: 'output:"ECONNRESET"' },
];
export default { title: "Workbench/TraceSearch", component: TraceSearch };
function Example(props) {
  const [value, setValue] = useState(props.initialValue ?? "");
  return (
    <TraceSearch
      {...props}
      value={value}
      onValueChange={setValue}
      tokens={parseTraceQuery(value).tokens}
      onRemoveToken={(token) => setValue(removeQueryToken(value, token))}
      suggestions={suggestions}
    />
  );
}
export const Default = { render: () => <Example /> };
export const SuggestionsOpen = { render: () => <Example defaultOpen /> };
export const RecentQueries = {
  render: () => (
    <Example
      defaultOpen
      recentQueries={['output:"ECONNRESET"', "tool:read_logs"]}
    />
  ),
};
export const Filters = {
  render: () => (
    <Example
      initialValue={'tool:read_logs tool.status:error "deploy preview"'}
    />
  ),
};
export const InvalidQuery = {
  render: () => (
    <Example
      initialValue="duration:soon"
      error="Use a duration such as duration:>3s or duration:>=500ms."
    />
  ),
};
export const Disabled = { render: () => <Example disabled /> };

export const Focused = {
  render: () => <Example inputProps={{ autoFocus: true }} />,
};
