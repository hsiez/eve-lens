import manifest from "./generated/token-manifest.json" with { type: "json" };

const tokens = manifest.themes.light.srgb;
const rows = (prefix) =>
  Object.entries(tokens)
    .filter(([path]) => path.startsWith(prefix))
    .map(([path, token]) => ({
      ...token,
      name: path.slice(prefix.length),
      variable: `--${token.name}`,
    }));

export const motionOptions = [
  ...rows("options.duration.").map((token) => ({
    ...token,
    category: "duration",
  })),
  ...rows("options.easing.").map((token) => ({ ...token, category: "easing" })),
];
export const motionDecisions = rows("decision.motion.");
export const interactionDelays = rows("decision.interaction.delay.");
