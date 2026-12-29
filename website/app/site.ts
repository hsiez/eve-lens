import { name } from "../../package.json";
import beta from "./beta.json";

export const { version, eveVersions } = beta;

export const site = "https://lens.h5.codes";
export const repository = "https://github.com/hsiez/eve-lens";
export const feedback = `${repository}/issues/new?template=beta-feedback.yml`;
export const release = `https://www.npmjs.com/package/${name}/v/${version}`;
export const title = "Lens — Local GUI for eve agents and trace inspection";
export const description =
  "Chat with eve agents, search local OpenTelemetry traces, and inspect tool calls in a timeline. Run Lens from your project with npx h5-lens@next.";
export const image = {
  url: `${site}/lens-social.png?v=2`,
  width: 1200,
  height: 630,
  type: "image/png",
  alt: "Lens — The local GUI for eve agents. Run npx h5-lens@next. The trace shows the message “Check the API logs.” above the stats and the selected read_logs tool call.",
};
