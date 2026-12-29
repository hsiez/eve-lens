import { createRequire } from "node:module";
import { mkdir } from "node:fs/promises";
import assert from "node:assert/strict";
import { clicks, captureWidth, captureHeight } from "./clicks.mjs";
import { connector, prompt } from "./typing.mjs";
const { chromium } = createRequire(
  new URL("../frontend/package.json", import.meta.url),
)("playwright");
await mkdir("public", { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME });
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 960 },
    deviceScaleFactor: 2,
    reducedMotion: "reduce",
    timezoneId: "UTC",
  });
  page.setDefaultTimeout(8000);
  await page.goto(process.env.LENS_URL || "http://127.0.0.1:3000/");
  const demo = page.locator(".eve-lens-demo:visible");
  const button = (name) => demo.getByRole("button", { name, exact: true });
  const option = (name) => page.getByRole("option", { name, exact: true });
  const click = async (action, target) => {
    await target.waitFor();
    const frame = await demo.boundingBox();
    const [dx, dy] = action.point;
    const point = { x: frame.x + dx, y: frame.y + dy };
    assert.ok(
      await target.evaluate(
        (node, { x, y }) =>
          node.contains(node.ownerDocument.elementFromPoint(x, y)),
        point,
      ),
      `Pointer misses ${target} at ${action.at}s`,
    );
    await page.mouse.click(point.x, point.y);
  };
  const shot = async (name, caret = "hide") => {
    await page.mouse.move(0, 0);
    await page.evaluate(() => globalThis.document.fonts.ready);
    await page.evaluate(() =>
      Promise.all(
        globalThis.document
          .getAnimations()
          .filter((a) => a.effect.getTiming().iterations !== Infinity)
          .map((a) => a.finished.catch(() => {})),
      ),
    );
    const png = await demo.screenshot({
      path: "public/" + name + ".png",
      animations: "disabled",
      caret,
    });
    assert.equal(png.readUInt32BE(16), captureWidth * 2, name + " width");
    assert.equal(png.readUInt32BE(20), captureHeight * 2, name + " height");
  };
  await demo.locator('tr[data-row-kind="trace"]').first().waitFor();

  await demo.evaluate((node) => node.scrollIntoView({ block: "center" }));
  await click(
    clicks.chat,
    demo.getByRole("tab", { name: "Chat", exact: true }),
  );
  const editor = demo.getByRole("textbox", { name: "Message" });
  await button("Chat options").waitFor();
  await shot("start");
  await click(clicks.options, button("Chat options"));
  await option("Files").waitFor();
  await shot("menu");
  const picking = page.waitForEvent("filechooser");
  await click(clicks.files, option("Files"));
  await (
    await picking
  ).setFiles({
    name: "deploy.json",
    mimeType: "application/json",
    buffer: Buffer.from(
      JSON.stringify(
        { service: "api", target: "preview", version: "2.1.0" },
        null,
        2,
      ),
    ),
  });
  await demo.getByText("deploy.json").first().waitFor();
  await shot("file");
  await editor.press("/");
  await option("help").waitFor();
  await shot("commands");
  await page.keyboard.press("Escape");
  await editor.press("$");
  const browse = option("Show skills");
  if (await browse.isVisible()) await browse.click();
  await option("verify-deploy").waitFor();
  await shot("skills");
  await click(clicks.skill, option("verify-deploy"));
  await shot("skill");
  const type = async (keys) => {
    for (const { key, image } of keys) {
      await page.keyboard.type(key);
      await shot(image, "initial");
    }
  };
  await page.addStyleTag({
    content: "[contenteditable], textarea { caret-animation: manual; }",
  });
  await type(connector);
  await page.keyboard.type("@");
  await option("Vercel").waitFor();
  await shot("connections");
  await click(clicks.connection, option("Vercel"));
  await shot("ready");
  await type(prompt);
  await shot("draft");
  await click(clicks.send, demo.getByRole("button", { name: /^Send/ }));
  await button("View trace").waitFor();
  await shot("reply");
  await click(clicks.trace, button("View trace"));
  await demo.getByRole("treeitem", { name: /read_logs/ }).waitFor();
  await demo
    .getByRole("heading", {
      name: prompt.map(({ key }) => key).join(""),
      exact: true,
    })
    .waitFor();
  await shot("trace");
  await click(clicks.timeline, button("Timeline"));
  await button("Close span inspector").waitFor();
  await shot("timeline");
  await click(clicks.close, button("Close span inspector"));
  await button("Close span inspector").waitFor({ state: "hidden" });
  await shot("waterfall");
  await click(clicks.logs, button("read_logs 420 ms"));
  await button("Close span inspector").waitFor();
  const pre = demo.locator(".eve-lens-trace-raw-panel pre");
  await pre.evaluate((node) => (node.scrollTop = node.scrollHeight));
  await shot("result");
  await click(clicks.tree, button("Tree"));
  await demo.getByRole("treeitem", { name: /read_logs/ }).waitFor();
} finally {
  await browser.close();
}
