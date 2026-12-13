import { ArchitectureDetails } from "./ArchitectureDetails";
import { LocalMachineDiagram } from "./LocalMachineDiagram";

export function WorkbenchArchitecture() {
  return (
    <div className="reader-details">
      <section
        className="reader-architecture"
        aria-labelledby="reader-architecture-heading"
      >
        <div>
          <h2 id="reader-architecture-heading">Inside eve-reader</h2>
          <p>
            eve-reader runs locally with a small Polka server, a SQLite search
            index, and a browser client for chatting with agents and exploring
            traces.
          </p>
          <p>
            The server uses your project’s Eve library to talk to the agent
            runtime and read the OpenTelemetry traces Eve already saves to disk.
          </p>
        </div>
        <LocalMachineDiagram />
      </section>

      <ArchitectureDetails />
    </div>
  );
}
