"use client";
import type { CSSProperties } from "react";
import { CopyButton } from "eve-lens-ui/components/CopyButton";
import { Tooltip } from "eve-lens-ui/components/Tooltip";

export function LaunchCommand({
  packageName,
  repository,
}: {
  packageName: string;
  repository: string;
}) {
  const command = `npx ${packageName}@next`;
  return (
    <>
      <div className="eve-lens-launch">
        <div className="eve-lens-terminal">
          <span className="eve-lens-directory">~/eve-project</span>
          <code>
            <span
              className="eve-lens-command"
              data-command={command}
              style={{ "--copy-characters": command.length } as CSSProperties}
            >
              {command}
              <svg
                className="eve-lens-copy-brush"
                aria-hidden="true"
                viewBox={`0 0 ${command.length * 10} 24`}
                preserveAspectRatio="none"
              >
                <pattern id="copy-dots" patternUnits="userSpaceOnUse" width="10" height="24">
                  <g fill="currentColor">
                    <circle cx="3" cy="8" r="1.3" />
                    <circle cx="7" cy="8" r="1.3" />
                    <circle cx="3" cy="12" r="1.3" />
                    <circle cx="7" cy="12" r="1.3" />
                    <circle cx="3" cy="16" r="1.3" />
                    <circle cx="7" cy="16" r="1.3" />
                  </g>
                </pattern>
                <rect width="100%" height="100%" fill="url(#copy-dots)" />
              </svg>
            </span>
          </code>
        </div>
        <CopyButton
          iconOnly
          size="large"
          className="eve-lens-launch-copy"
          label="Copy command"
          value={command}
        />
      </div>
      <Tooltip>
        <Tooltip.Trigger
          className="eve-lens-github"
          render={
            <a href={repository} aria-label="GitHub">
              <svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor">
                <use href="/github-mark.svg#mark" />
              </svg>
            </a>
          }
        />
        <Tooltip.Content>GitHub</Tooltip.Content>
      </Tooltip>
    </>
  );
}
