import { Worker } from 'node:worker_threads';
import { validateSearch } from './index.js';

export function createTraceSearch(adapter) {
  let worker,
    sequence = 0,
    closed = false;
  const pending = new Map();
  const unavailable = (message) =>
    Object.assign(new Error(message), { status: 503 });
  function rejectPending(error) {
    for (const request of pending.values()) request.reject(error);
    pending.clear();
  }
  function dispatch() {
    const next = pending.values().next().value;
    if (!next || next.running) return;
    next.running = true;
    try {
      worker.postMessage({ id: next.id, options: next.input });
    } catch (error) {
      pending.delete(next.id);
      next.reject(error);
      dispatch();
    }
  }
  function start() {
    if (
      typeof adapter.project !== 'string' ||
      typeof adapter.traceSources !== 'function'
    )
      throw unavailable('Trace search requires a project-backed Eve adapter.');
    const active = new Worker(new URL('./worker.js', import.meta.url), {
      workerData: { project: adapter.project },

      execArgv: [],
      resourceLimits: { maxOldGenerationSizeMb: 512 },
    });
    worker = active;
    active.on('message', ({ id, result, error }) => {
      const request = pending.get(id);
      if (!request) return;
      pending.delete(id);
      if (error)
        request.reject(
          Object.assign(new Error(error.message), { status: error.status })
        );
      else request.resolve(result);
      dispatch();
    });
    active.on('error', (error) => {
      if (worker !== active) return;
      worker = undefined;
      rejectPending(
        unavailable(
          `Trace search worker failed (${error.code ?? 'runtime error'}). Retry the request.`
        )
      );
    });
    active.on('exit', () => {
      if (worker !== active) return;
      worker = undefined;
      rejectPending(
        unavailable('Trace search worker stopped. Retry the request.')
      );
    });
  }
  return {
    async search(input, signal) {
      signal?.throwIfAborted();
      validateSearch(input);
      if (closed) throw unavailable('Trace search is closed.');
      if (input.agentId !== undefined) adapter.selectAgent(input.agentId);
      if (pending.size >= 16)
        throw unavailable('Trace search is busy. Retry shortly.');
      if (!worker) start();
      const id = ++sequence;
      function abort() {
        const request = pending.get(id);
        if (!request || request.running) return;
        pending.delete(id);
        request.reject(signal.reason);
      }
      return new Promise((resolve, reject) => {
        pending.set(id, { id, input, resolve, reject });
        signal?.addEventListener('abort', abort, { once: true });
        dispatch();
      }).finally(() => signal?.removeEventListener('abort', abort));
    },
    async close() {
      closed = true;
      rejectPending(unavailable('Trace search is closed.'));
      const active = worker;
      worker = undefined;
      await active?.terminate();
    },
  };
}
