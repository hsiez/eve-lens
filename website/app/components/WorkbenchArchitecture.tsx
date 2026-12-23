import { ArchitectureDetails } from "./ArchitectureDetails";
import { LocalMachineDiagram } from "./LocalMachineDiagram";

export function WorkbenchArchitecture() {
  return (
    <div className="eve-lens-details">
      <section
        className="eve-lens-architecture"
        aria-labelledby="eve-lens-architecture-heading"
      >
        <div>
          <h2 id="eve-lens-architecture-heading">Inside Lens</h2>
          <p>
            Lens runs locally with a small Polka server, a SQLite search
            index, and a browser client for chatting with agents and exploring
            traces.
          </p>
          <p>
            The server uses your project’s eve library to talk to the agent
            runtime and read the OpenTelemetry traces eve already saves to disk.
          </p>
        </div>
        <LocalMachineDiagram />
      </section>

      <ArchitectureDetails />
    </div>
  );
}
