import localFont from "next/font/local";
import { dependencies, name, version } from "../../package.json";
import eveVersions from "../../src/eve-versions.json";
import { EveLensSite } from "./components/EveLensSite";
import { LaunchCommand } from "./components/LaunchCommand";
import { DiagramSurfaceShade } from "./components/MachineDiagramSvg";
import { WorkbenchArchitecture } from "./components/WorkbenchArchitecture";

const linked = localFont({
  src: "./wordmark-linked.woff2",
  variable: "--wordmark-linked",
  adjustFontFallback: false,
});
const original = localFont({
  src: "./wordmark-original.woff2",
  variable: "--wordmark-original",
  adjustFontFallback: false,
  preload: false,
});

const repository = "https://github.com/hsiez/eve-lens";
export default function Home() {
  return (
    <EveLensSite
      intro={
        <header
          id="original"
          className={`eve-lens-intro ${linked.variable} ${original.variable}`}
        >
          <div className="eve-lens-brand">
            <h1 className="eve-lens-wordmark">LENS</h1>
            <span className="eve-lens-beta eve-lens-diagram-box eve-lens-diagram-workbench-box">
              <svg aria-hidden="true" viewBox="0 0 52 26" preserveAspectRatio="none">
                <defs>
                  <DiagramSurfaceShade id="beta-depth" />
                </defs>
                <path
                  d="M1 17 Q1 19 3 20.5 L9 24 Q10 25 12 25 H47 Q49 25 50 24 L43 20 Z"
                  fill="url(#beta-depth)"
                />
                <path
                  className="eve-lens-diagram-server-shade"
                  d="M43 20 L50 24 Q51 23 51 21 V9 Q51 7 49 6 L43 2 Q42 1 40 1 Z"
                />
                <rect className="eve-lens-diagram-top" x="1" y="1" width="43" height="20" rx="4" />
              </svg>
              Beta
            </span>
          </div>
          <p>The local GUI for eve agents.</p>
          <div className="eve-lens-start">
            <LaunchCommand packageName={name} repository={repository} />
            <div className="eve-lens-requirements">
              <span>Node.js <b>24+</b></span>
              <span>eve <b>{eveVersions.join(", ")}</b></span>
            </div>
          </div>
        </header>
      }
    >
      <dl className={`eve-lens-footprint ${linked.variable}`} aria-label="Lens footprint">
        <div>
          <dt>Compressed package</dt>
          <dd className="eve-lens-package-size">
            <span>~</span>1 <span>MB</span>
          </dd>
        </div>
        <div>
          <dt>eve config changes required</dt>
          <dd>0</dd>
        </div>
        <div>
          <dt>Direct npm dependencies</dt>
          <dd>{Object.keys(dependencies).length}</dd>
        </div>
      </dl>
      <WorkbenchArchitecture />
      <footer className="eve-lens-footer">
        <p>
          <a href={`https://www.npmjs.com/package/${name}/v/${version}`}>
            v{version}
          </a>{" "}·{" "}
          <a href={repository}>Open source on GitHub ↗</a> ·{" "}
          <a href={`${repository}/blob/main/LICENSE`}>MIT license</a>
        </p>
        <p>
          Lens is an independent project, unaffiliated with eve or Vercel.
        </p>
      </footer>
    </EveLensSite>
  );
}
