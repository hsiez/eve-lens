import manifest from '../package.json' with { type: 'json' };

export const invocation = 'npx ' + manifest.name + (manifest.version.includes('-') ? '@' + manifest.version : '');
