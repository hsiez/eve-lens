import { styleText } from 'node:util';

const orbit = '⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏';

const sweepFrames = 15;
const brush = '⠿⠿⠿⠿⠿';

const roles = {
  primary: 'bold', secondary: 'dim', action: 'magenta', link: 'underline',
  success: 'green', warning: 'yellow', error: 'red',
};

function wrapNotice(text, columns, indent = '     ') {
  const available = columns - indent.length;
  const lines = [];
  for (const paragraph of text.split('\n')) {
    let rest = paragraph;
    while (rest.length > available) {
      const boundary = rest.lastIndexOf(' ', available);
      const end = boundary > 0 ? boundary : rest.indexOf(' ');
      if (end < 0) break;
      lines.push(rest.slice(0, end));
      rest = rest.slice(end + 1);
    }
    lines.push(rest);
  }
  return lines.join('\n' + indent);
}

export function terminal(stream, env = process.env, options = {}) {
  const interactive = Boolean(stream.isTTY && !env.CI && env.TERM !== 'dumb' &&
    !options['non-interactive'] && !options.json);
  const color = interactive && !options['no-color'] && !env.NO_COLOR && env.FORCE_COLOR !== '0';
  const paint = (role, text) => color ? styleText(roles[role], text, { validateStream: false }) : text;
  const bold = text => paint('primary', text);
  const muted = text => paint('secondary', text);
  const purple = color && stream.getColorDepth?.(env) >= 8;
  const command = text => purple ? '\x1b[38;5;141m' + text + '\x1b[39m' : paint('action', text);
  let previousPhase;
  const line = (text = '') => {
    previousPhase = undefined;
    stream.write(text + '\n');
  };
  const width = () => stream.columns || 80;

  const rail = interactive ? muted('│') : '';
  function section(name) {
    if (!interactive) return;
    if (name === 'eve-lens') line(rail);
    line(rail + '  ' + muted(name));
    if (name === 'eve-lens') line(rail);
  }

  function fields(rows, inset = 2, prefix = '') {
    const indent = prefix + ' '.repeat(inset);
    const labelWidth = Math.max(8, ...rows.map(([label]) => label.length));
    const size = labelWidth + 2;
    for (const [label, value] of rows) {
      const stacked = (prefix ? 1 : 0) + inset + size + value.length > width();
      const gap = stacked ? '\n' + indent + '  ' : ' '.repeat(size - label.length);
      line(indent + muted(label) + gap + value);
    }
  }

  function running(project, url) {
    success('Workbench ready');
    line(rail);
    fields([['Project', project], ['Stop', 'Ctrl+C']], 2, rail);
    line(rail);
    line((interactive ? muted('└') + '  ' : '') + paint('link', url) + '\n');
  }

  function notice(role, symbol, heading = '', detail = '') {
    if (!interactive) {
      const prefix = role === 'warning' ? 'Warning: ' : role === 'error' ? 'Error: ' : '';
      return line(prefix + [heading, detail].filter(Boolean).join(' '));
    }
    const title = heading ? bold(wrapNotice(heading, width())) : '';
    const body = detail ? wrapNotice(detail, width()) : '';
    line('  ' + paint(role, symbol) + '  ' + [title, body].filter(Boolean).join('\n     '));
  }

  function success(heading) {
    if (!interactive) return line(heading);
    line(paint('success', '◼') + '  ' + bold(wrapNotice(heading, width(), '│  ')));
  }
  const warning = (heading, detail) => notice('warning', '!', heading, detail);
  const error = (message, heading) => notice('error', '×', interactive ? heading : '', message);
  const link = url => line((interactive ? '     ' : '') + paint('link', url) + '\n');
  function action(text, label) {
    if (!interactive) return line((label ? label + '\n' : '') + text);
    if (label) line('\n  ' + label);
    line(muted('↳') + '  ' + command(text) + '\n');
  }

  function sweep(previous, label, frame) {
    const before = '   ' + previous;
    const after = '   ' + label;
    const length = Math.max(before.length, after.length);
    const head = frame <= brush.length ? frame : brush.length +
      Math.round(length * (frame - brush.length) / (sweepFrames - brush.length));
    const start = Math.max(0, head - brush.length);
    const revealed = after.padEnd(length).slice(0, start);
    const dots = brush.slice(0, Math.min(head, length) - start);
    const remaining = before.padEnd(length).slice(head);
    return revealed + dots + muted(remaining);
  }

  async function progress(label, operation) {
    if (!interactive) return operation();
    if (env.NO_MOTION || width() < 20 || width() <= label.length + 3) {
      line(rail + '  ' + label + '…');
      return operation();
    }
    const previous = previousPhase;
    previousPhase = undefined;
    let orbitFrame = 0;
    let timer;
    const draw = () => {
      stream.write('\r' + orbit[orbitFrame % orbit.length] + '  ' + label);
      orbitFrame++;
    };
    const spin = () => {
      draw();
      timer = setInterval(draw, 100);
    };
    if (previous && previous !== label && width() > previous.length + 3) {
      let frame = 0;
      const advance = () => {
        if (frame === sweepFrames) {
          clearInterval(timer);
          spin();
          return;
        }
        stream.write('\r' + sweep(previous, label, ++frame));
      };
      advance();
      timer = setInterval(advance, 20);
    } else {
      spin();
    }
    try {
      const result = await operation();
      if (orbitFrame > 0) previousPhase = label;
      return result;
    } finally {
      clearInterval(timer);
      stream.write('\r\x1b[2K');
    }
  }
  return { interactive, bold, command, line, section, running, fields, success, action, link, warning, error, progress };
}

export function projectCommand(command, project) {
  if (!project || project === process.cwd()) return command;
  return command + ' --project ' + quotePath(project);
}

export function quotePath(project) {
  return process.platform === 'win32' ? '"' + project + '"' : "'" + project.replaceAll("'", "'\\''") + "'";
}
