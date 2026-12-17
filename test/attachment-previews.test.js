import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createAttachmentPreviews } from '../src/attachment-previews.js';

const receipt = { sessionId: 'session', deliveryId: 'delivery' };
const lookup = { agentId: 'agent', ...receipt, index: 1 };

async function send(cache, files, response = Response.json(receipt)) {
  const message = [{ type: 'text', text: 'Review' }, ...files.map(bytes => ({
    type: 'file', filename: 'same.pdf', mediaType: 'application/pdf',
    data: 'data:application/pdf;base64,' + bytes.toString('base64'),
  }))];
  const body = JSON.stringify({ message });
  const capture = cache.capture(new Blob([body]).stream());
  assert.equal(await new Response(capture.stream).text(), body);
  await capture.save('agent', response, 'session');
}

test('same-name attachment previews are isolated by agent, session, delivery and part', async () => {
  const cache = createAttachmentPreviews();
  const files = [Buffer.from('first'), Buffer.from('second')];
  await send(cache, files);
  assert.deepEqual(cache.read(lookup), files[0]);
  assert.deepEqual(cache.read({ ...lookup, index: 2 }), files[1]);
  for (const field of Object.keys(lookup))
    assert.equal(cache.read({ ...lookup, [field]: 'other' }), undefined);
  assert.equal(createAttachmentPreviews().read(lookup), undefined);
});

test('rejected uploads and mismatched receipts do not populate the preview cache', async () => {
  const cache = createAttachmentPreviews();
  for (const response of [
    Response.json(receipt, { status: 400 }),
    Response.json({ ...receipt, sessionId: 'other' }),
    Response.json({ ...receipt, ok: false }),
  ]) await send(cache, [Buffer.from('rejected')], response);
  assert.equal(cache.read(lookup), undefined);
});

test('restored image bytes stay scoped to their original session and message part', () => {
  const bytes = Buffer.from([137, 80, 78, 71]);
  const cache = createAttachmentPreviews([{ ...lookup, bytes }]);
  assert.deepEqual(cache.read(lookup), bytes);
  assert.equal(cache.read({ ...lookup, sessionId: 'other' }), undefined);
  assert.equal(cache.read({ ...lookup, index: 0 }), undefined);
});

test('a new file evicts the oldest part without dropping the rest of its delivery', () => {
  const bytes = Buffer.alloc(8 * 1024 * 1024);
  const entries = [1, 2, 3].map(index => ({ ...lookup, index, bytes }));
  const cache = createAttachmentPreviews([...entries, { ...lookup, deliveryId: 'new', bytes: Buffer.from([1]) }]);
  assert.equal(cache.read(lookup), undefined);
  assert.equal(cache.read({ ...lookup, index: 2 }), bytes);
  assert.equal(cache.read({ ...lookup, index: 3 }), bytes);
  assert.equal(cache.read({ ...lookup, deliveryId: 'new' })[0], 1);
});
