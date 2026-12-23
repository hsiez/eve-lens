import assert from 'node:assert/strict';
import test from 'node:test';
import { stripVTControlCharacters } from 'node:util';
import { terminal } from '../src/terminal.js';

function capture(isTTY, columns = 80) {
  const writes = [];
  const ui = terminal({ isTTY, columns, write: text => writes.push(text) }, {});
  return { ui, writes };
}

test('redirected output has no terminal control codes or transient progress', async () => {
  const { ui, writes } = capture(false);
  await ui.progress('Checking', async () => ui.success('Installed'));
  assert.equal(writes.join(''), 'Installed\n');
});

test('a failed install clears its animated line and stops drawing', async t => {
  t.mock.timers.enable({ apis: ['setInterval'] });
  const { ui, writes } = capture(true);
  await assert.rejects(ui.progress('Installing', async () => {
    t.mock.timers.tick(100);
    assert.notEqual(stripVTControlCharacters(writes[0]), stripVTControlCharacters(writes[1]));
    throw new Error('Offline');
  }), /Offline/);
  assert.equal(writes.at(-1), '\r\x1b[2K');
  const count = writes.length;
  t.mock.timers.tick(1000);
  assert.equal(writes.length, count);
});

test('short terminals avoid wrapping live progress onto a second line', async () => {
  const { ui, writes } = capture(true, 18);
  await ui.progress('Installing', async () => {});
  assert.deepEqual(writes.map(stripVTControlCharacters), ['│  Installing…\n']);
  assert.doesNotMatch(writes.join(''), /\r/);
});

test('plain presentation preserves meaning and narrow output keeps values intact', async () => {
  const writes = [];
  const ui = terminal({ isTTY: true, columns: 40, write: text => writes.push(text) }, { NO_MOTION: '1' }, { 'no-color': true });
  const project = '/projects/workspace with spaces/my-agent';
  ui.fields([['Project', project]]);
  await ui.progress('Checking releases', async () => {});
  ui.warning('Model setup unavailable.');
  ui.action('npx eve-lens@0.1.0');
  const output = writes.join('');
  assert.equal(stripVTControlCharacters(output), output);
  assert.ok(output.includes('Checking releases…'));
  assert.ok(output.includes('Project\n    ' + project));
  assert.ok(output.includes('  !  Model setup unavailable.'));
  assert.ok(output.includes('↳  npx eve-lens@0.1.0'));
});

test('field keys are dimmed without affecting values or alignment', () => {
  const { ui, writes } = capture(true, 40);
  ui.fields([['Project', 'my-agent'], ['Save to', 'devDependencies']]);
  assert.equal(writes[0], '  \x1b[2mProject\x1b[22m   my-agent\n');
  assert.equal(stripVTControlCharacters(writes[1]), '  Save to   devDependencies\n');
});

test('long installs keep progress on one line and clear it on success at any terminal height', async t => {
  t.mock.timers.enable({ apis: ['setInterval'] });
  for (const [columns, rows] of [[67, 30], [80, 11], [120, 40]]) {
    const writes = [];
    const ui = terminal({ isTTY: true, columns, rows, write: text => writes.push(text) }, {});
    await ui.progress('Checking Eve', async () => t.mock.timers.tick(1100));
    assert.equal(writes.at(-1), '\r\x1b[2K');
    assert.equal(writes.length, 13);
    assert.equal(writes[0], writes[10]);
    for (const frame of writes.slice(0, -1)) {
      assert.match(stripVTControlCharacters(frame), /^\r[⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏] {2}Checking Eve$/);
    }
  }
});

test('Orbit fills its own cell, grows a five-cell brush and returns without moving the label', async t => {
  t.mock.timers.enable({ apis: ['setInterval'] });
  const { ui, writes } = capture(true);
  await ui.progress('Checking compatibility', async () => {});
  const start = writes.length;
  await ui.progress('Installing', async () => {
    t.mock.timers.tick(280);
    const frames = writes.slice(start).map(stripVTControlCharacters);
    assert.equal(frames.length, 15);
    assert.ok(frames.every(frame => frame.startsWith('\r') && frame.length === frames[0].length));
    for (let count = 1; count <= 5; count++) {
      assert.equal(frames[count - 1], '\r' + '⠿'.repeat(count) + '   Checking compatibility'.slice(count));
    }
    assert.ok(frames.some(frame => frame.includes('Insta⠿⠿⠿⠿⠿') && frame.endsWith('ity')));
    assert.equal(frames.at(-1).trimEnd(), '\r   Installing');
    t.mock.timers.tick(20);
    assert.equal(writes.at(-1), '\r⠋  Installing');
    t.mock.timers.tick(100);
    assert.equal(writes.at(-1), '\r⠙  Installing');
  });
  assert.equal(writes.at(-1), '\r\x1b[2K');
});

test('finished work clears the timer and a message breaks the transition chain', async t => {
  t.mock.timers.enable({ apis: ['setInterval'] });
  const { ui, writes } = capture(true);
  await ui.progress('Checking', async () => {});
  assert.equal(await ui.progress('Installing', async () => 42), 42);
  assert.equal(writes.at(-1), '\r\x1b[2K');
  const count = writes.length;
  t.mock.timers.tick(1000);
  assert.equal(writes.length, count);
  await ui.progress('Checking', async () => {});
  ui.line('Continue?');
  await ui.progress('Verifying', async () => assert.equal(writes.at(-1), '\r⠋  Verifying'));
});

test('wrapped notices align continuation lines with the message after the status marker', () => {
  const message = 'Update declined. eve-lens cannot start with Eve 1.0.0-rc.18 until you update the package.';
  for (const columns of [40, 80]) {
    const { ui, writes } = capture(true, columns);
    ui.warning(message);
    ui.error(message);
    ui.success(message);
    for (const write of writes) {
      const lines = stripVTControlCharacters(write).trimEnd().split('\n');
      assert.ok(lines.length > 1);
      assert.ok(lines.every(line => line.length <= columns));
      const indent = lines[0].startsWith('◼') ? '│  ' : '     ';
      assert.ok(lines.slice(1).every(line => line.startsWith(indent) && /\S/.test(line[indent.length])));
      assert.equal(lines.map(line => line.slice(indent.length)).join(' '), message);
    }
  }
  const plain = capture(false, 40);
  plain.ui.warning(message);
  assert.deepEqual(plain.writes, ['Warning: ' + message + '\n']);
});

test('terminal emphasis stops before explanations, versions and recovery commands', () => {
  for (const columns of [40, 80]) {
    const { ui, writes } = capture(true, columns);
    ui.warning('Update required', 'eve-lens cannot start with Eve 1.0.0-rc.18.');
    ui.error('Check the release list.', 'No compatible release found.');
    ui.error('Unknown failure. Try again.');
    ui.action('npx eve-lens@0.2.0');
    const output = writes.join('');
    const headings = output.split('\x1b[1m').slice(1).map(part => part.split('\x1b[22m')[0]);
    assert.deepEqual(headings, ['Update required', 'No compatible release found.']);
    assert.ok(stripVTControlCharacters(output).includes('  ×  No compatible release found.\n     Check the release list.'));
  }
});

test('suggested commands use purple on 256-color terminals and respect basic and unstyled output', () => {
  for (const [depth, disabled, expected] of [
    [8, false, '\x1b[38;5;141mstart\x1b[39m'],
    [24, false, '\x1b[38;5;141mstart\x1b[39m'],
    [4, false, '\x1b[35mstart\x1b[39m'],
    [8, true, 'start'],
  ]) {
    const ui = terminal({ isTTY: true, getColorDepth: () => depth }, {}, { 'no-color': disabled });
    assert.equal(ui.command('start'), expected);
  }
});

test('the Lens handoff keeps the rail in column one and ends at a copyable URL', () => {
  const { ui, writes } = capture(true, 40);
  ui.section('Eve setup');
  ui.section('eve-lens');
  ui.running('/my-agent', 'http://127.0.0.1:4567/');
  assert.deepEqual(stripVTControlCharacters(writes.join('')).trimEnd().split('\n'), [
    '│  Eve setup', '│', '│  eve-lens', '│', '◼  Workbench ready', '│',
    '│  Project   /my-agent', '│  Stop      Ctrl+C', '│', '└  http://127.0.0.1:4567/',
  ]);
});

test('a fast stage cancels its brush and immediately shows the next stage with Orbit', async t => {
  t.mock.timers.enable({ apis: ['setInterval'] });
  const { ui, writes } = capture(true);
  await ui.progress('Checking', async () => {});
  await ui.progress('Installing', async () => t.mock.timers.tick(40));
  const before = writes.length;
  await ui.progress('Verifying', async () => {
    assert.equal(writes[before], '\r⠋  Verifying');
    t.mock.timers.tick(300);
    assert.deepEqual(writes.slice(before + 1), ['\r⠙  Verifying', '\r⠹  Verifying', '\r⠸  Verifying']);
  });
  await ui.progress('Starting', async () => {
    assert.equal(stripVTControlCharacters(writes.at(-1)), '\r⠿  Verifying');
  });
  assert.equal(writes.at(-1), '\r\x1b[2K');
});

test('monochrome terminals still draw Orbit and the brush without color codes', async t => {
  t.mock.timers.enable({ apis: ['setInterval'] });
  for (const [env, options] of [[{ NO_COLOR: '1' }, {}], [{}, { 'no-color': true }]]) {
    const writes = [];
    const ui = terminal({ isTTY: true, columns: 80, write: text => writes.push(text) }, env, options);
    await ui.progress('Checking', async () => {});
    await ui.progress('Installing', async () => t.mock.timers.tick(300));
    assert.equal(writes[0], '\r⠋  Checking');
    assert.ok(writes.some(frame => frame.includes('⠿⠿⠿⠿⠿')));
    assert.equal(writes.at(-2), '\r⠋  Installing');
    const frames = writes.join('').replaceAll('\r\x1b[2K', '');
    assert.equal(stripVTControlCharacters(frames), frames);
  }
});
