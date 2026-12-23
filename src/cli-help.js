import { invocation } from './cli-invocation.js';
import supportedVersions from './eve-versions.json' with { type: 'json' };

export function showHelp(output, login) {
  output.line(output.bold(login ? 'eve-lens login [provider] [options]' : 'eve-lens [options]'));
  output.line(login ? 'Connect a model using Eve’s interactive prompts.' : 'Open the workbench without adding eve-lens to your project.');
  output.line('Requires Eve ' + supportedVersions.join(' or ') + '.');
  if (!login) {
    output.line();
    output.fields([['login [provider]', 'Connect or switch models in the terminal.']]);
  }
  output.line();
  output.line(output.bold('Options'));
  output.fields([
    ['--project PATH', 'Use this folder instead of the current one.'],
    ...login ? [] : [
      ['--port PORT', 'Use a specific port. The default is a free port.'],
      ['--eve-headers FILE', 'Read Eve request headers from JSON.'],
      ['--no-open', 'Skip opening the browser.'],
      ['--non-interactive', 'Skip prompts, animation and browser launch.'],
      ['--json', 'Print a machine-readable result.'],
    ],
    ['--no-color', 'Disable terminal styling.'],
    ['-v, --version', 'Print the eve-lens version.'],
    ['-h, --help', 'Show help.'],
  ]);
  output.action(login ? invocation + ' login vercel' : invocation, 'Example');
}
