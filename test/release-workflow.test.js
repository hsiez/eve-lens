import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { parse } from 'yaml';

const workflow = parse(readFileSync(new URL('../.github/workflows/release.yml', import.meta.url), 'utf8'));
const { npm, github } = workflow.jobs;
const stage = npm.steps.find(step => step.name === 'Stage the verified archive').run;
const confirm = github.steps.find(step => step.name === 'Confirm approved npm version and integrity').run;

function fixture(t, version) {
  const cwd = mkdtempSync(join(tmpdir(), 'lens-release-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const filename = 'eve-lens-' + version + '.tgz';
  const integrity = 'sha512-' + createHash('sha512').update('tested').digest('base64');
  writeFileSync(join(cwd, filename), 'tested');
  writeFileSync(join(cwd, 'pack.json'), JSON.stringify([{ id: 'eve-lens@' + version, filename, integrity }]));
  const run = (script, registry) => execFileSync('bash', ['-eo', 'pipefail', '-c', `
    npm() {
      case "$1" in
        view) echo "$REGISTRY" ;;
        stage) echo "$*" ;;
        *) exit 2 ;;
      esac
    }
    ${script}
  `], {
    cwd, encoding: 'utf8', stdio: 'pipe',
    env: { PATH: process.env.PATH, CHANNEL: version.includes('-') ? 'next' : 'latest',
      TAG: 'v' + version, GITHUB_STEP_SUMMARY: join(cwd, 'summary'), REGISTRY: JSON.stringify(registry) },
  });
  return { run, integrity, archive: join(cwd, filename) };
}

test('staging cannot publish a GitHub release or directly approve npm content', () => {
  assert.equal(workflow.on.workflow_dispatch.inputs.mode.default, 'verify');
  assert.equal(npm.environment, 'npm');
  assert.match(npm.if, /inputs.mode == 'stage'/);
  assert.match(github.if, /inputs.mode == 'finalize'/);
  for (const job of Object.values(workflow.jobs)) {
    for (const step of job.steps) assert.doesNotMatch(step.run ?? '', /npm (publish|stage approve)\b/);
  }
});

test('first stable staging accepts the npm placeholder and rejects regressions and changed bytes', t => {
  const { run, archive } = fixture(t, '0.2.0');
  for (const latest of ['0.0.0-stage', '0.1.0']) {
    assert.equal(run(stage, latest).trim(), 'stage publish ./eve-lens-0.2.0.tgz --access public --tag latest --ignore-scripts');
  }
  for (const latest of ['0.10.0', '0.0.0-other', null]) assert.throws(() => run(stage, latest));
  writeFileSync(archive, 'changed');
  assert.throws(() => run(stage, '0.0.0-stage'));
});

test('beta staging uses next and GitHub finalization requires the approved version, channel and bytes', t => {
  const version = '0.2.0-beta.6';
  const { run, integrity } = fixture(t, version);
  assert.match(run(stage, null), /--tag next /);
  const approved = { version, dist: { integrity }, 'dist-tags': { next: version } };
  for (const value of [null, { ...approved, version: '0.0.0-stage' }, { ...approved, dist: {} }, { ...approved, 'dist-tags': { latest: version } }]) {
    assert.throws(() => run(confirm, value));
  }
  assert.doesNotThrow(() => run(confirm, approved));
});
