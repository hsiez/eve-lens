import manifest from '../package.json' with { type: 'json' };

export const invocation = manifest.version.includes('-') ? 'npx eve-lens@' + manifest.version : 'npx eve-lens';
