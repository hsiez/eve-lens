import { InstallActions } from "./components/InstallActions";
import { ReaderSite } from "./components/ReaderSite";
import { WorkbenchArchitecture } from "./components/WorkbenchArchitecture";

export default function Home() {
  return (
    <ReaderSite
      intro={
        <div className="reader-intro">
          <header className="reader-intro-copy">
            <h1>Local workbench for eve agents</h1>
            <p>
              Sometimes a GUI is preferred. Use eve-reader to locally inspect and
              interact with your eve agents.
            </p>
          </header>
          <div className="reader-install" id="install">
            <p>Install with npm from your Eve project root, or fork on GitHub.</p>
            <InstallActions />
          </div>
        </div>
      }
    >
      <WorkbenchArchitecture />
    </ReaderSite>
  );
}
