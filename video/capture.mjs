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
  await page.goto(process.env.LENS_URL || "http://127.0.0.1:3000/");
  const demo = page.locator(".eve-lens-demo:visible");
  const tab = (name) => demo.getByRole("tab", { name, exact: true });
  const shot = async (name) => {
    await page.mouse.move(0, 0);
    await page.evaluate(() => globalThis.document.fonts.ready);
    await demo.screenshot({
      path: "public/" + name + ".png",
      animations: "disabled",
      caret: "hide",
    });
  };
  await demo.locator('tr[data-row-kind="trace"]').first().waitFor();
  await page.addStyleTag({
    content: ".eve-lens-demo { --eve-lens-size-panel-reading: 304px; }",
  });
  await tab("Chat").click();
  await shot("chat");
  const message = demo.getByRole("textbox", { name: "Message" });
  const prompt = await demo
    .getByRole("article", { name: "user message" })
    .locator("p")
    .innerText();
  const mask = await page.addStyleTag({
    content: ".eve-lens-conversation article {visibility:hidden}",
  });
  await message.fill(prompt.trim());
  await shot("compose");
  await message.fill("");
  await mask.evaluate((el) => el.remove());
  await demo.getByRole("button", { name: "View trace", exact: true }).click();
  await demo.getByRole("treeitem", { name: /read_logs/ }).waitFor();
  await shot("trace");
  await demo
    .getByRole("treeitem", { name: /chat fixture-model/ })
    .first()
    .click();
  await shot("model");
  await demo.getByRole("treeitem", { name: /read_logs/ }).click();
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
