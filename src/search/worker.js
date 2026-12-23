import { parentPort, workerData } from 'node:worker_threads';
import { loadEve } from '../eve-adapter.js';
import { TraceSearchIndex } from './index.js';

let index;
async function initialize() {
  const adapter = await loadEve(workerData.project);
  const modules = await Promise.all([
    adapter.internal('instrumentation/tracing/local/trace-reader.js'),
    adapter.internal('instrumentation/tracing/local/trace-summary.js'),
    adapter.internal('instrumentation/tracing/local/trace-operations.js'),
  ]);
  const temporaryDatabase = '';
  return new TraceSearchIndex(
    temporaryDatabase,
    adapter.traceSources(),
    Object.assign({}, ...modules)
  );
}
parentPort.on('message', async ({ id, options }) => {
  try {
    index ??= await initialize();
    parentPort.postMessage({ id, result: await index.search(options) });
  } catch (error) {
    parentPort.postMessage({
      id,
      error: { message: error.message, status: error.status ?? 503 },
    });
  }
});
