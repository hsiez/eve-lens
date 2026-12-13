"use client";

import { CopyButton } from "even-ui/components/CopyButton";
import { Tooltip } from "even-ui/components/Tooltip";

const repoUrl = "https://github.com/hsiez/even";
const program = "npm";
const argumentsText = "install --save-dev even-workbench";
const command = `${program} ${argumentsText}`;

function CopyInstallCommand() {
  return (
    <div className="reader-command-card">
      <code>
        <span className="reader-command-path">
          ~/eve-project <span aria-hidden="true">›</span>
        </span>{" "}
        <span className="reader-command-arguments">
          <span className="reader-command-program">{program}</span>{" "}
          {argumentsText}
        </span>
      </code>
      <CopyButton
        iconOnly
        value={command}
        label="Copy install command"
        tooltip="Copy command"
        size="small"
      />
    </div>
  );
}

export function InstallActions() {
  return (
    <div className="reader-install-actions">
      <CopyInstallCommand />
      <Tooltip>
        <Tooltip.Trigger
          className="reader-fork-link"
          render={
            <a
              href={`${repoUrl}/fork`}
              target="_blank"
              rel="noreferrer"
              aria-label="Fork on GitHub"
            >
              <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                <use href="/github-mark.svg#mark" />
              </svg>
            </a>
          }
        />
        <Tooltip.Content>Fork repo</Tooltip.Content>
      </Tooltip>
    </div>
  );
}
