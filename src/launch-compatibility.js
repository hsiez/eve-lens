import manifest from '../package.json' with { type: 'json' };
import { projectCommand, quotePath } from './terminal.js';
import { readRecommendations } from './compatibility-index.js';

const releaseList = 'https://github.com/hsiez/eve-lens/releases';
const releases = releaseList + '/latest';
const indexUrl = releases + '/download/eve-compatibility.json';

function noRelease(eve) {
  return Object.assign(new Error('No tested eve-lens release is listed for Eve ' + eve + '. Check releases for supported versions.'), { heading: 'No compatible release found.', link: releases });
}

function loadIndex(status, eve) {
  return status.progress('Checking compatibility with Eve ' + eve, fetchIndex);
}

async function fetchIndex() {
  let response;
  try {
    response = await fetch(indexUrl, { signal: AbortSignal.timeout(10_000) });
  } catch {
    throw new Error('Could not check compatible eve-lens versions. Check your connection to GitHub and retry.');
  }
  if (response.status === 404) {
    throw Object.assign(new Error('GitHub has no compatibility list for the latest eve-lens release. Check releases before retrying.'), { link: releaseList });
  }
  if (!response.ok) {
    throw Object.assign(new Error('GitHub could not return compatible versions (HTTP ' + response.status + '). Try again later.'), { link: releases });
  }
  const index = await response.json().catch(() => null);
  try {
    return readRecommendations(index);
  } catch (error) {
    const issue = error.code === 'INVALID_SCHEMA' ? 'has an invalid format' : 'contains an invalid version';
    throw Object.assign(new Error('Cannot verify compatibility. The release list ' + issue + '. Check for a corrected release.', { cause: error }), { link: releases });
  }
}

export async function suggestCompatibleLaunch({ project, version: eve }, status, values) {
  const recommendations = await loadIndex(status, eve);
  if (!Object.hasOwn(recommendations, eve)) throw noRelease(eve);
  const version = recommendations[eve];
  if (version === manifest.version) {
    throw Object.assign(new Error('eve-lens ' + version + ' lists Eve ' + eve + ' as compatible but cannot run it. Check for a corrected release.'), { heading: 'Compatibility mismatch.', link: releases });
  }
  let command = projectCommand('npx eve-lens@' + version, project);
  if (values.port !== '0') command += ' --port ' + values.port;
  if (values['eve-headers']) command += ' --eve-headers ' + quotePath(values['eve-headers']);
  for (const flag of ['no-open', 'no-color', 'non-interactive', 'json']) {
    if (values[flag]) command += ' --' + flag;
  }
  throw Object.assign(new Error('eve-lens ' + manifest.version + ' cannot run Eve ' + eve + '. Run the compatible version without changing project dependencies.'), {
    heading: 'Different version required.',
    command,
  });
}
