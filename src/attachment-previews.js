import { TransformStream } from 'node:stream/web';

const fileLimit = 8 * 1024 * 1024;
const cacheLimit = 3 * fileLimit;

export function createAttachmentPreviews(initial = []) {
  const entries = new Map();
  let total = 0;
  function key(agentId, sessionId, deliveryId, index) {
    return JSON.stringify([agentId, sessionId, deliveryId, String(index)]);
  }
  function remember(id, bytes) {
    if (entries.has(id) || !bytes.length || bytes.length > fileLimit) return;
    entries.set(id, bytes);
    total += bytes.length;
    while (total > cacheLimit) {
      const oldest = entries.keys().next().value;
      total -= entries.get(oldest).length;
      entries.delete(oldest);
    }
  }
  for (const { agentId, sessionId, deliveryId, index, bytes } of initial) {
    remember(key(agentId, sessionId, deliveryId, index), bytes);
  }
  return {
    read({ agentId, sessionId, deliveryId, index }) {
      return entries.get(key(agentId, sessionId, deliveryId, index));
    },
    capture(body) {
      let parts;
      let length = 0;
      const chunks = [];
      const stream = body.pipeThrough(new TransformStream({
        transform(chunk, controller) {
          length += chunk.byteLength;
          if (length <= 2 * cacheLimit) chunks.push(chunk);
          else chunks.length = 0;
          controller.enqueue(chunk);
        },
        flush() {
          if (!chunks.length) return;
          const data = Buffer.concat(chunks);
          chunks.length = 0;
          try {
            parts = JSON.parse(data).message;
          } catch {
            return;
          }
        },
      }));
      return {
        stream,
        async save(agentId, response, session) {
          if (!response.ok || !Array.isArray(parts)) return;
          const receipt = await response.clone().json().catch(() => null);
          if (!receipt?.deliveryId || receipt.ok === false || !receipt.sessionId || (session && session !== receipt.sessionId)) return;
          for (const [index, part] of parts.entries()) {
            if (part?.type !== 'file' || typeof part.mediaType !== 'string' || typeof part.data !== 'string') continue;
            const prefix = 'data:' + part.mediaType + ';base64,';
            if (!part.data.startsWith(prefix)) continue;
            if (part.data.length > prefix.length + 4 * Math.ceil(fileLimit / 3)) continue;
            const bytes = Buffer.from(part.data.slice(prefix.length), 'base64');
            remember(key(agentId, receipt.sessionId, receipt.deliveryId, index), bytes);
          }
        },
      };
    },
  };
}
