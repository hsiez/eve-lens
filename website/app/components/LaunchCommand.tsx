"use client";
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
            <span className="eve-lens-command" data-command={command}>
              {command}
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
