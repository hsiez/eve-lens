export function actionError(error, fallback) {
  const reason = error instanceof Error ? error.message.trim() : "";
  if (/^offline\.?$/i.test(reason)) return "Offline. Reconnect and try again.";
  if (reason === "Failed to fetch" || reason === "Network request failed")
    return "Connection failed. Check your connection and retry.";
  if (!reason || reason.length > 80 || reason.includes("\n")) return fallback;
  if (/[.!?]\s/.test(reason)) return reason;
  const problem = reason.replace(/[.!?]$/, "");
  return `${problem}. Try again.`;
}
