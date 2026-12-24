import { createRequire } from "node:module";
import { mkdir } from "node:fs/promises";
const { chromium } = createRequire(
  new URL("../frontend/package.json", import.meta.url),
)("playwright");
await mkdir("public", { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME });
try {
  const page = await browser.newPage({
    viewport: { width: 960, height: 900 },
    deviceScaleFactor: 3,
    reducedMotion: "reduce",
    timezoneId: "UTC",
  });
  page.setDefaultTimeout(8000);
  await page.goto(process.env.LENS_URL || "http://127.0.0.1:3000/");
  const demo = page.locator(".eve-lens-demo:visible");
  const button = (name) => demo.getByRole("button", { name, exact: true });
  const option = (name) => page.getByRole("option", { name, exact: true });
  const shot = async (name) => {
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
    await demo.screenshot({
      path: "public/" + name + ".png",
      animations: "disabled",
      caret: "hide",
    });
  };
  await demo.locator('tr[data-row-kind="trace"]').first().waitFor();
  await page.addStyleTag({
    content: ".eve-lens-demo { --eve-lens-size-panel-reading: 320px; }",
  });
  await demo.getByRole("tab", { name: "Chat", exact: true }).click();
  await demo.evaluate((node) => node.scrollIntoView({ block: "center" }));
  const editor = demo.getByRole("textbox", { name: "Message" });
  await button("Chat options").waitFor();
  await button("Chat options").click();
  await option("Files").waitFor();
  await shot("menu");
  const picking = page.waitForEvent("filechooser");
  await option("Files").click();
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
  await option("verify-deploy").click();
  await shot("skill");
  await page.keyboard.type("on ");
  await page.keyboard.type("@");
  await option("Vercel").waitFor();
  await shot("connections");
  await option("Vercel").click();
  await shot("ready");
  await page.keyboard.type("Check the API logs.");
  await shot("draft");
  await page.keyboard.press("Enter");
  await button("View trace").waitFor();
  await shot("reply");
  await button("View trace").click();
  await demo.getByRole("treeitem", { name: /read_logs/ }).waitFor();
  await shot("trace");
  await button("Timeline").click();
  const narrow = await page.addStyleTag({
    content:
      ".eve-lens-home-trace-page-viewer { width: 380px; } .eve-lens-span-timeline { --timeline-operations-width: 220px; }",
  });
  await shot("timeline");
  await button("Close span inspector").click();
  await shot("waterfall");
  await demo.getByText("read_logs", { exact: true }).first().click();
  await narrow.evaluate((node) => node.remove());
  await button("Tree").click();
  await page.addStyleTag({
    content:
      ".eve-lens-home-trace-page-viewer { --trace-outline-width: 566px; }",
  });
  const pre = demo.locator(".eve-lens-trace-raw-panel pre");
  await pre.evaluate((node) => (node.scrollTop = node.scrollHeight));
  await shot("result");
} finally {
  await browser.close();
}
