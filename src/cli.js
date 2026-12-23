#!/usr/bin/env node
import { invocation } from './cli-invocation.js';
import { readFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { loadEve, UnsupportedEveError } from './eve-adapter.js';
import manifest from '../package.json' with { type: 'json' };
import { parseJson } from './eve-project.js';
import { terminal } from './terminal.js';
import { showHelp } from './cli-help.js';
import { openBrowser } from './open-browser.js';

function parseCommand() {
  const args = process.argv.slice(2);
  const login = args[0] === 'login';
  if (login) args.shift();
  else if (args[0] && !args[0].startsWith('-')) throw new Error('Unknown command. Run ' + invocation + ' --help.');
  const { values, positionals } = parseArgs({
    allowPositionals: login,
    args,
    options: {
      project: { type: 'string', default: process.cwd() },
      json: { type: 'boolean' },
      'no-color': { type: 'boolean' },
      'non-interactive': { type: 'boolean' },
      version: { type: 'boolean', short: 'v' },
      help: { type: 'boolean', short: 'h' },
      ...(login ? {} : {
        port: { type: 'string', default: '0' },
        'eve-headers': { type: 'string' },
        'no-open': { type: 'boolean', default: false },
      }),
    },
  });
  if (positionals.length > 1) throw new Error('Use ' + invocation + ' login [provider]. Never pass API keys as arguments.');
  return { login, values, provider: positionals[0] };
}

async function readHeaders(file) {
  if (!file) return;
  const text = await readFile(file, 'utf8').catch(error => {
    throw new Error('Cannot read ' + file + '. Check the --eve-headers path and file permissions.', { cause: error });
  });
  const eveHeaders = parseJson(text, file, 'load Eve request headers');
  if (!eveHeaders || Array.isArray(eveHeaders) || typeof eveHeaders !== 'object' ||
      Object.values(eveHeaders).some(value => typeof value !== 'string')) {
    throw new Error('Use a JSON object with string values in ' + file + ', for example {"Accept":"application/json"}.');
  }
  let validated;
  try {
    validated = new Headers(eveHeaders);
  } catch {
    throw new Error('Invalid header in ' + file + '. Check header names and remove line breaks from values.');
  }
  const reserved = [...validated.keys()].find(name =>
    ['host', 'origin', 'content-length', 'connection', 'transfer-encoding'].includes(name) || name.startsWith('x-eve-dev-'));
  if (reserved) throw new Error('Remove ' + reserved + ' from ' + file + '. eve-lens manages this header.');
  return Object.fromEntries(validated);
}

async function main({ login, values, provider }) {
  const output = terminal(process.stdout, process.env, values);
  const status = terminal(process.stderr, process.env, values);
  if (values.help) {
    showHelp(output, login);
  } else if (values.version) {
    console.log(values.json ? JSON.stringify({ version: manifest.version }) : manifest.version);
  } else if (login) {
    if (values['no-color']) process.env.NO_COLOR = '1';
    const { loginCommand } = await import('./login-command.js');
    await loginCommand(await loadEve(values.project), provider, output);
  } else {
    const port = Number(values.port);
    if (!/^\d+$/.test(values.port) || !Number.isInteger(port) || port > 65535) {
      throw new Error('Use a port from 0 to 65535 or omit --port to choose a free port.');
    }
    const eveHeaders = await readHeaders(values['eve-headers']);
    const human = process.stdout.isTTY && !values.json && !process.env.CI;
    let adapter;
    try {
      const discover = () => loadEve(values.project);
      adapter = human ? await status.progress('Checking Eve', discover) : await discover();
    } catch (error) {
      if (error.code === 'ERR_MODULE_NOT_FOUND') {
        throw new Error('Could not load Eve from ' + values.project + '. Reinstall project dependencies and retry.', { cause: error });
      }
      if (!(error instanceof UnsupportedEveError)) throw error;
      const { suggestCompatibleLaunch } = await import('./launch-compatibility.js');
      return suggestCompatibleLaunch(error, status, values);
    }
    if (output.interactive && !eveHeaders) {
      const { offerLogin } = await import('./login-command.js');
      await offerLogin(adapter.project, values, output);
    }
    const { startServer } = await import('./server.js');
    const start = () => startServer(adapter, { port, eveHeaders });
    const server = human ? await status.progress('Starting eve-lens', start) : await start();
    if (human) {
      output.running(adapter.project, server.browserUrl);
    } else console.log(JSON.stringify({ url: server.url, browserUrl: server.browserUrl, token: server.token, project: adapter.project, eveVersion: adapter.version }));
    if (!values['no-open'] && !values['non-interactive']) openBrowser(server.browserUrl, {
      onFailure: () => status.warning('Browser did not open.', 'Open the URL above manually.'),
    });
    let stopping = false;
    const stop = async () => {
      if (stopping) return;
      stopping = true;
      await server.close();
    };
    process.once('SIGINT', stop);
    process.once('SIGTERM', stop);
  }
}

let parsed;
try {
  parsed = parseCommand();
  await main(parsed);
} catch (error) {
  if (error.code === 'EADDRINUSE') error.message = 'Port ' + error.port + ' is in use. Omit --port to choose a free port.';
  if (typeof error.code === 'string' && error.code.startsWith('ERR_PARSE_ARGS')) {
    const scope = process.argv[2] === 'login' ? ' login' : '';
    if (scope === ' login') error.message = 'Invalid login options';
    error.message = error.message.split('\n')[0] + '. Run ' + invocation + scope + ' --help for options.';
  }
  const message = error.message;
  const options = parsed?.values ?? {
    json: process.argv.includes('--json'),
    'no-color': process.argv.includes('--no-color'),
    'non-interactive': process.argv.includes('--non-interactive'),
  };
  if (options.json) {
    console.error(JSON.stringify({ error: message, code: error.code ?? 'CLI_ERROR', link: error.link, command: error.command }));
  } else {
    const status = terminal(process.stderr, process.env, options);
    status.error(message, error.heading);
    if (error.code === 'EVE_MISSING') {
      status.fields([['Project', error.project]], 5);
      status.line('\n  Set up Eve');
    }
    if (error.link) status.link(error.link);
    else if (error.command) status.action(error.command);
  }
  process.exitCode = 1;
}
