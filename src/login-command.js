import { invocation } from './cli-invocation.js';
import { probeServer } from './development-server.js';
import { projectCommand } from './terminal.js';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';

export async function missingConnection(internal, appRoot) {
  const { readAuthoredModelSelection } = await internal('setup/flows/model-source-change.js');
  const model = await readAuthoredModelSelection(appRoot);
  if (!model) return false;
  const { DevelopmentServerState } = await internal('internal/nitro/host/dev-server-state.js');
  const record = await new DevelopmentServerState({ appRoot }).read();
  if (await probeServer(internal, record)) return false;
  const { parseModelHelper } = await internal('shared/model-helper.js');
  const provider = parseModelHelper(model)?.helper;
  if (provider === 'chatgpt') {
    const { getDefaultCodexTokenBroker } = await internal('models/openai/chatgpt/token-broker.js');
    const { kind } = await getDefaultCodexTokenBroker().refreshState();
    return kind === 'signed-out' || kind === 'reauth-required';
  }
  const { isMissingModelCredentialError } = await internal('models/auth/development-broker-protocol.js');
  try {
    if (provider) {
      const { resolveModelApiKey } = await internal('models/auth/api-key.js');
      await resolveModelApiKey(provider);
    } else {
      const { resolveGatewayModelCredential } = await internal('models/auth/gateway-credential.js');
      await resolveGatewayModelCredential();
    }
    return false;
  } catch (error) {
    if (isMissingModelCredentialError(error)) return true;
    throw error;
  }
}

export async function loginCommand(adapter, provider, output, { offer = false } = {}) {
  const { internal, environmentRoot } = adapter;
  const { loginConnectionForCommand, LOGIN_CONNECTION_COMMAND_HINT, CONNECTION_OPTIONS } = await internal('setup/flows/model-login-options.js');
  let selected = loginConnectionForCommand(provider);
  if (provider !== undefined && !selected) {
    throw new Error('Choose a provider with ' + invocation + ' login. Supported names: ' + LOGIN_CONNECTION_COMMAND_HINT);
  }
  if (!output.interactive || !process.stdin.isTTY) {
    throw new Error('Run ' + invocation + ' login in an interactive terminal. Enter keys only in Eve’s masked prompt.');
  }
  const agents = adapter.traceSources();
  if (!agents.length && !offer) throw new Error('No agents in workspace. Set --project to an Eve application.');
  const { loadDevelopmentEnvironmentFiles } = await internal('cli/dev/environment.js');
  await loadDevelopmentEnvironmentFiles(environmentRoot);
  const candidates = [];
  for (const agent of agents) {
    if (!offer || await missingConnection(internal, agent.appRoot)) candidates.push(agent);
  }
  if (!candidates.length) return;
  const { createPrompter } = await internal('setup/prompter.js');
  const { runModelLogin } = await internal('setup/flows/model-login.js');
  const { WizardCancelledError } = await internal('setup/step.js');
  const prompter = createPrompter();
  output.section('Eve setup');
  try {
    const agent = candidates.length === 1 ? candidates[0] : adapter.selectAgent(await prompter.select({
      message: 'Choose an agent',
      options: candidates.map(({ id }) => ({ value: id, label: id })),
    }));
    if (offer) {
      selected = await prompter.select({
        message: agents.length > 1 ? 'Connect a model for ' + agent.id : 'Connect a model for chat',
        options: [...CONNECTION_OPTIONS, { value: 'skip', label: 'Skip for now' }],
      });
      if (selected === 'skip') return;
    }
    const result = await runModelLogin({ appRoot: environmentRoot, agentRoot: agent.appRoot, selected, prompter });
    if (result.kind === 'cancelled') return;
    prompter.log.section('Model connected', result.model?.id ? [result.model.id] : []);
  } catch (error) {
    if (!(error instanceof WizardCancelledError)) throw error;
    return;
  } finally {
    if (offer) output.section('eve-lens');
  }
  if (!offer) {
    output.section('eve-lens');
    output.action(projectCommand(invocation, adapter.project), 'Start or restart eve-lens');
  }
}

export async function offerLogin(project, values, output) {
  if (!output.interactive || !process.stdin.isTTY) return;
  const script = fileURLToPath(new URL('./login-child.js', import.meta.url));
  const child = spawn(process.execPath, [script], {
    cwd: project,
    stdio: 'inherit',
    env: { ...process.env, EVE_DEV: '1', ...(values['no-color'] ? { NO_COLOR: '1' } : {}) },
  });
  const [code, signal] = await once(child, 'exit');
  if (signal) throw new Error('Model setup interrupted.');
  if (code) {
    output.warning('Model setup unavailable.', 'You can still browse traces.');
    output.action(projectCommand(invocation + ' login', project), 'Retry setup');
  }
}
