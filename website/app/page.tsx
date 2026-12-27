import localFont from "next/font/local";
import { dependencies, name } from "../../package.json";
import { description, eveVersions, image, release, repository, site, version } from "./site";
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

const software = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "Lens",
  url: site,
  description,
  image: image.url,
  applicationCategory: "DeveloperApplication",
  runtimePlatform: "Node.js 24+",
  softwareRequirements: `eve ${eveVersions.join(" or ")}`,
  softwareVersion: version,
  installUrl: release,
  sameAs: [repository],
  license: `${repository}/blob/main/LICENSE`,
  isAccessibleForFree: true,
  offers: { "@type": "Offer", price: 0, priceCurrency: "USD" },
};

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
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(software).replace(/</g, "\\u003c") }}
      />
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
      <footer id="footer" className={`eve-lens-footer ${linked.variable}`}>
        <div className="eve-lens-footer-brand">
          <a href="#" aria-label="Lens, back to top" className="eve-lens-wordmark">
            LENS
          </a>
          <a className="eve-lens-release" href={release}>
            npm v{version} <span aria-hidden="true">↗</span>
          </a>
        </div>
        <nav aria-label="Project">
          <a href={repository}>GitHub <span aria-hidden="true">↗</span></a>
          <a href={`${repository}/blob/main/CHANGELOG.md`}>Changelog</a>
          <a href={`${repository}/blob/main/LICENSE`} aria-label="MIT license">
            MIT<span> license</span>
          </a>
        </nav>
        <div className="eve-lens-footer-notice">
          <span>© 2026 H5</span>
          <span>Lens is an independent project, unaffiliated with eve or Vercel.</span>
        </div>
      </footer>
    </EveLensSite>
  );
}
