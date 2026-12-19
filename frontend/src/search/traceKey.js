export function traceKey({ agentId, traceId }) {
  return JSON.stringify([agentId, traceId]);
}
