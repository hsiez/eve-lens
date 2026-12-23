import { invocation } from './cli-invocation.js';
import supportedVersions from './eve-versions.json' with { type: 'json' };

export function showHelp(output, login) {
  output.line(output.bold(login ? 'h5-lens login [provider] [options]' : 'h5-lens [options]'));
  output.line(login ? 'Connect a model using eve’s interactive prompts.' : 'Open the workbench without adding Lens to your project.');
  output.line('Requires eve ' + supportedVersions.join(' or ') + '.');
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
      ['--eve-headers FILE', 'Read eve request headers from JSON.'],
      ['--no-open', 'Skip opening the browser.'],
      ['--non-interactive', 'Skip prompts, animation and browser launch.'],
      ['--json', 'Print a machine-readable result.'],
    ],
    ['--no-color', 'Disable terminal styling.'],
    ['-v, --version', 'Print the Lens version.'],
    ['-h, --help', 'Show help.'],
  ]);
  output.action(login ? invocation + ' login vercel' : invocation, 'Example');
}
