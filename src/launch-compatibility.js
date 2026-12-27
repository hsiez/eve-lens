import manifest from '../package.json' with { type: 'json' };
import supported from './eve-versions.json' with { type: 'json' };
import { projectCommand, quotePath } from './terminal.js';
import { readRecommendations } from './compatibility-index.js';

const releaseList = 'https://github.com/hsiez/eve-lens/releases';
const indexUrl = releaseList + '/latest/download/eve-compatibility.json';

function noRelease(eve) {
  const message = 'No tested Lens release is listed for eve ' + eve + '. Lens ' + manifest.version
    + ' supports eve ' + supported.join(', ') + '. Check the release notes for other versions.';
  return Object.assign(new Error(message), { heading: 'No compatible release found.', link: releaseList });
}

function loadIndex(status, eve) {
  return status.progress('Checking compatibility with eve ' + eve, fetchIndex);
}

async function fetchIndex() {
  let response;
  try {
    response = await fetch(indexUrl, { signal: AbortSignal.timeout(10_000) });
  } catch {
    throw new Error('Could not check compatible Lens versions. Check your connection to GitHub and retry.');
  }
  if (response.status === 404) return {};
  if (!response.ok) {
    throw Object.assign(new Error('GitHub could not return compatible versions (HTTP ' + response.status + '). Try again later.'), { link: releaseList });
  }
  const index = await response.json().catch(() => null);
  try {
    return readRecommendations(index);
  } catch (error) {
    const issue = error.code === 'INVALID_SCHEMA' ? 'has an invalid format' : 'contains an invalid version';
    throw Object.assign(new Error('Cannot verify compatibility. The release list ' + issue + '. Check for a corrected release.', { cause: error }), { link: releaseList });
  }
}

export async function suggestCompatibleLaunch({ project, version: eve }, status, values) {
  const recommendations = await loadIndex(status, eve);
  if (!Object.hasOwn(recommendations, eve)) throw noRelease(eve);
  const version = recommendations[eve];
  if (version === manifest.version) {
    throw Object.assign(new Error('Lens ' + version + ' lists eve ' + eve + ' as compatible but cannot run it. Check for a corrected release.'), { heading: 'Compatibility mismatch.', link: releaseList });
  }
  let command = projectCommand('npx ' + manifest.name + '@' + version, project);
  if (values.port !== '0') command += ' --port ' + values.port;
  if (values['eve-headers']) command += ' --eve-headers ' + quotePath(values['eve-headers']);
  for (const flag of ['no-open', 'no-color', 'non-interactive', 'json']) {
    if (values[flag]) command += ' --' + flag;
  }
  throw Object.assign(new Error('Lens ' + manifest.version + ' cannot run eve ' + eve + '. Run the compatible version without changing project dependencies.'), {
    heading: 'Different version required.',
    command,
  });
}
