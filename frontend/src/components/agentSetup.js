export const agentSetupUrl =
  "https://eve.dev/docs/getting-started#create-a-project";

export function canStartChat(agents, workspaceLoading) {
  return !workspaceLoading && agents.length > 0;
}
