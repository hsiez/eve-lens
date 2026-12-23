import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { loginCommand, missingConnection } from '../src/login-command.js';

test('login never echoes a misplaced API key or starts interactive auth in a pipeline', async () => {
  const result = spawnSync(process.execPath, ['src/cli.js', 'login', 'vercel-api-key', 'private-value', '--json'], { encoding: 'utf8' });
  assert.equal(result.status, 1);
  assert.doesNotMatch(result.stderr, /private-value/);
  assert.match(JSON.parse(result.stderr).error, /Never pass API keys/);
  const adapter = {
    async internal(path) {
      assert.equal(path, 'setup/flows/model-login-options.js');
      return { loginConnectionForCommand: name => name === 'vercel-api-key' ? 'ai-gateway-key' : undefined };
    },
  };
  await assert.rejects(loginCommand(adapter, 'vercel-api-key', { interactive: false }), /interactive terminal/);
  await assert.rejects(loginCommand(adapter, 'private-value', {}), error =>
    error.message.includes('Choose a provider') && !error.message.includes('private-value'));
});

test('automatic setup only prompts for a known missing model connection', async () => {
  const missing = new Error('missing');
  const unavailable = new Error('unavailable');
  let model;
  let state;
  const modules = {
    'setup/flows/model-source-change.js': { readAuthoredModelSelection: () => model },
    'internal/nitro/host/dev-server-state.js': { DevelopmentServerState: class { async read() {} } },
    'shared/model-helper.js': { parseModelHelper: id => id === 'gateway' ? undefined : { helper: id } },
    'models/openai/chatgpt/token-broker.js': { getDefaultCodexTokenBroker: () => ({ refreshState: () => ({ kind: state }) }) },
    'models/auth/development-broker-protocol.js': { isMissingModelCredentialError: error => error === missing },
    'models/auth/api-key.js': { resolveModelApiKey(provider) {
      assert.equal(provider, 'openai');
      if (state instanceof Error) throw state;
    } },
    'models/auth/gateway-credential.js': { resolveGatewayModelCredential() {
      assert.equal(model, 'gateway');
      if (state instanceof Error) throw state;
    } },
  };
  const check = () => missingConnection(path => modules[path], '/app');
  assert.equal(await check(), false);
  for (model of ['gateway', 'openai']) {
    state = missing;
    assert.equal(await check(), true);
    state = 'ready';
    assert.equal(await check(), false);
    state = unavailable;
    await assert.rejects(check(), unavailable);
  }
  model = 'chatgpt';
  for (state of ['ready', 'unavailable', 'signed-out', 'reauth-required']) {
    assert.equal(await check(), ['signed-out', 'reauth-required'].includes(state));
  }
});
