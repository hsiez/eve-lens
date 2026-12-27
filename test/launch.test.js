import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const run = promisify(execFile);
const eve = '99.0.0';
let workspace, cli, network, version;

before(async () => {
  workspace = await mkdtemp(join(tmpdir(), 'eve-lens-launch-'));
  let root = fileURLToPath(new URL('../', import.meta.url));
  if (process.env.EVE_LENS_TARBALL) {
    await run('tar', ['-xzf', process.env.EVE_LENS_TARBALL, '-C', workspace]);
    root = join(workspace, 'package');
  }
  cli = join(root, 'src/cli.js');
  version = JSON.parse(await readFile(join(root, 'package.json'), 'utf8')).version;
  network = join(workspace, 'network.mjs');
  await writeFile(network, `
    globalThis.fetch = async url => {
      if (url !== 'https://github.com/hsiez/eve-lens/releases/latest/download/eve-compatibility.json') throw new Error('Unexpected request');
      return Response.json(JSON.parse(process.env.INDEX), { status: Number(process.env.STATUS) });
    };
  `);
});

after(async () => rm(workspace, { recursive: true, force: true }));

async function project(name, withEve = false) {
  const cwd = join(workspace, name);
  await mkdir(cwd);
  await writeFile(join(cwd, 'package.json'), '{"private":true}');
  if (withEve) {
    const folder = join(cwd, 'node_modules/eve');
    await mkdir(folder, { recursive: true });
    await writeFile(join(folder, 'package.json'), JSON.stringify({ name: 'eve', version: eve }));
    await writeFile(join(folder, 'index.js'), 'throw new Error("Unexpected execution");');
    await writeFile(join(cwd, 'package-lock.json'), '{}');
  }
  return cwd;
}

function launch(cwd, args = [], index = {}, status = 200) {
  const env = { PATH: process.env.PATH, HOME: workspace, INDEX: JSON.stringify(index), STATUS: String(status) };
  return run(process.execPath, ['--import', network, cli, ...args], { cwd, env, timeout: 5000 });
}

test('bare launch owns help and rejects retired project management commands offline', async () => {
  const cwd = await project('help');
  assert.equal((await launch(cwd, ['--version'])).stdout.trim(), version);
  const { stdout } = await launch(cwd, ['--help']);
  assert.match(stdout, /h5-lens \[options\]/);
  assert.match(stdout, /--no-open/);
  assert.doesNotMatch(stdout, /install|--allow-downgrade/);
  const loginHelp = (await launch(cwd, ['login', '--help'])).stdout;
  assert.doesNotMatch(loginHelp, /--no-open/);
  const spec = version.includes('-') ? 'h5-lens@' + version : 'h5-lens';
  assert.ok(loginHelp.includes('npx ' + spec + ' login vercel'));
  for (const command of ['install', 'start']) await assert.rejects(launch(cwd, [command]), /Unknown command/);
  await assert.rejects(launch(cwd, ['--dry-run']), /Unknown option/);
  await assert.rejects(launch(cwd, ['--project', 'missing']), /Project folder not found/);
});

test('missing eve stops launch and login with setup docs and leaves the project untouched', async () => {
  const cwd = await project('no-eve');
  const link = 'https://eve.dev/docs/getting-started';
  for (const args of [[], ['login']]) {
    await assert.rejects(launch(cwd, args), error => {
      assert.equal(error.code, 1);
      assert.equal(error.stdout, '');
      assert.match(error.stderr, /eve is not installed/);
      assert.ok(error.stderr.includes(link));
      return true;
    });
  }
  await assert.rejects(launch(cwd, ['--json']), error => {
    assert.deepEqual(JSON.parse(error.stderr), { error: 'eve is not installed.', code: 'EVE_MISSING', link });
    return true;
  });
  assert.deepEqual(await readdir(cwd), ['package.json']);
  assert.equal(await readFile(join(cwd, 'package.json'), 'utf8'), '{"private":true}');
});

test('a version mismatch offers an exact one-off launch without editing dependencies or revealing headers', async () => {
  const cwd = await project('project with spaces', true);
  const headers = join(workspace, 'my headers.json');
  await writeFile(headers, '{"X-Test":"private-value"}');
  const args = ['--project', cwd, '--no-open', '--port', '4321', '--json', '--eve-headers', headers];
  for (const target of ['0.0.9', '99.1.0']) {
    const index = { schemaVersion: 1, recommended: { [eve]: target } };
    await assert.rejects(launch(workspace, args, index), ({ stderr, stdout }) => {
      assert.equal(stdout, '');
      assert.doesNotMatch(stderr, /private-value/);
      const result = JSON.parse(stderr);
      assert.ok(result.command.startsWith('npx h5-lens@' + target + ' --project '));
      assert.ok(result.command.includes('project with spaces'));
      assert.match(result.command, /--port 4321 --eve-headers .*my headers.json. --no-open --json$/);
      return true;
    });
    await assert.rejects(launch(cwd, [], index), error => error.stderr.trim().endsWith('npx h5-lens@' + target));
  }
  assert.equal(await readFile(join(cwd, 'package-lock.json'), 'utf8'), '{}');
  assert.equal(await readFile(join(cwd, 'package.json'), 'utf8'), '{"private":true}');
  assert.deepEqual(await readdir(join(cwd, 'node_modules')), ['eve']);
});

test('invalid, missing and contradictory recommendations never suggest running an unverified release', async () => {
  const cwd = await project('bad-index', true);
  await assert.rejects(launch(cwd, ['--json'], null, 404), ({ stderr }) => {
    const result = JSON.parse(stderr);
    assert.ok(result.error.includes('eve ' + eve));
    assert.ok(result.error.includes('supports eve 1.21.0, 1.25.0, 1.28.0'));
    assert.equal(result.link, 'https://github.com/hsiez/eve-lens/releases');
    assert.equal(result.command, undefined);
    return true;
  });
  await assert.rejects(launch(cwd, [], null, 503), /HTTP 503/);
  await assert.rejects(launch(cwd), /invalid format/);
  const check = target => launch(cwd, [], { schemaVersion: 1, recommended: { [eve]: target } });
  await assert.rejects(check(undefined), /No tested Lens release/);
  await assert.rejects(check('latest'), /invalid version/);
  await assert.rejects(check(version), version.includes('-') ? /invalid version/ : /cannot run it/);
});

test('invalid eve metadata and header files identify the input without printing secrets', async () => {
  const cwd = await project('bad-files', true);
  await writeFile(join(cwd, 'node_modules/eve/package.json'), '{"name":"eve"}');
  await assert.rejects(launch(cwd), /Missing eve version .*Reinstall project dependencies/);
  const start = () => launch(cwd, ['--eve-headers', 'headers.json']);
  await writeFile(join(cwd, 'headers.json'), '{\n "key": "private-value",\n}');
  await assert.rejects(start(), ({ stderr }) => {
    assert.match(stderr, /headers.json at line 3 column 1.*load eve request headers/);
    assert.doesNotMatch(stderr, /private-value/);
    return true;
  });
  await writeFile(join(cwd, 'headers.json'), '{"origin":"private-value"}');
  await assert.rejects(start(), /Remove origin from headers.json/);
});
