import { loadEve } from './eve-adapter.js';
import { loginCommand } from './login-command.js';
import { terminal } from './terminal.js';

try {
  await loginCommand(await loadEve(process.cwd()), undefined, terminal(process.stdout), { offer: true });
} catch {
  process.exitCode = 1;
}
