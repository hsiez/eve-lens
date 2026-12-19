import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

const files = execFileSync("git", ["ls-files", "-z", "*.md"], {
  encoding: "utf8",
});
for (const file of files.split("\0").filter(Boolean)) {
  if (!existsSync(file)) continue;
  const source = readFileSync(file, "utf8").replace(/^```[^]*?^```/gm, "");
  for (const [, link] of source.matchAll(/\[[^\]\n]+\]\(([^)\s]+)\)/g)) {
    if (/^(?:[a-z]+:|\/\/)/i.test(link)) continue;
    const [path, anchor] = link.split("#");
    const target = path
      ? resolve(dirname(file), decodeURIComponent(path))
      : file;
    if (existsSync(target)) {
      if (!anchor || !target.endsWith(".md")) continue;
      const headings = readFileSync(target, "utf8").match(/^#+ .+$/gm) ?? [];
      if (
        headings.some(
          (line) =>
            line
              .replace(/^#+ /, "")
              .toLowerCase()
              .replace(/[^\p{L}\p{N}_ -]/gu, "")
              .replaceAll(" ", "-") === anchor,
        )
      )
        continue;
    }
    console.error(`${file} has a broken link to ${link}`);
    process.exitCode = 1;
  }
}
