import assert from "node:assert/strict";
import axe from "axe-core";
import { chromium } from "playwright";

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const demo = page.locator(".eve-lens-demo:visible");
  const button = (name) => demo.getByRole("button", { name, exact: true });
  const tab = (name) => demo.getByRole("tab", { name, exact: true });
  for (const width of [1280, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(process.argv[2] ?? "http://127.0.0.1:3000/");
    await demo.locator('tr[data-row-kind="trace"]').first().waitFor();
    await tab("Trace view").click();
    const stats = demo.getByRole("group", { name: "Trace stats" });
    const raw = demo.getByRole("region", { name: "Raw span inspector" });
    if (width <= 560) {
      const selected = demo.getByRole("treeitem", {
        name: /read_logs/,
        selected: true,
      });
      await selected.waitFor();
      assert.equal(await stats.isVisible(), false);
      assert.equal(await raw.isVisible(), false);
      const strip = demo.locator(".eve-lens-workbench-tab-scroll");
      assert.ok(
        await strip.evaluate((node) => node.scrollWidth <= node.clientWidth),
      );
      const json = button("Span JSON");
      await json.click();
      await raw
        .getByText(/read_logs/)
        .first()
        .waitFor();
      assert.equal(await selected.isVisible(), false);
      await button("Close span inspector").click();
      assert.ok(await json.evaluate((node) => node === document.activeElement));
      await selected.waitFor();
      await button("Stats").click();
    } else {
      await raw.waitFor();
    }
    await stats.waitFor();
    for (const label of ["Timing", "Steps", "Usage", "IDs"]) {
      assert.ok(await stats.getByLabel(label, { exact: true }).isVisible());
    }
    await button("New tab").click();
    const launcher = demo.locator(".eve-lens-tab-home:visible");
    await launcher.waitFor();
    await page.addScriptTag({ content: axe.source });
    const issues = await launcher.evaluate(async (node) =>
      (await window.axe.run(node)).violations.map(({ id }) => id),
    );
    assert.deepEqual(issues, []);
    assert.ok(
      await tab("+ New Tab").evaluate(
        (node) => node === document.activeElement,
      ),
    );
    assert.ok(
      await launcher.evaluate((node) => node.scrollWidth <= node.clientWidth),
    );
    await button("New Chat").click();
    const message = demo.getByRole("textbox", { name: "Message" });
    assert.ok(await message.isDisabled());
    await demo.getByRole("combobox", { name: "Agent" }).click();
    await page.getByRole("option", { name: "research", exact: true }).click();
    await message.fill("Inspect the preview");
    await message.press("Enter");
    await demo.getByText(/This demo uses a canned reply/).waitFor();
    assert.equal(await button("View trace").count(), 0);
    await button("New tab").click();
    await button("Open traces dashboard").click();
    await demo.getByRole("combobox", { name: "Search traces" }).waitFor();
    await button("New tab").click();
    await demo
      .getByRole("button", { name: /Can you verify the deployment/ })
      .click();
    await button("View trace").waitFor();
    await button("Traces").click();
    const search = demo.getByRole("combobox", { name: "Search traces" });
    await search.waitFor();
    assert.match(await search.inputValue(), /^session:/);
    await tab("Chat").click();
    assert.equal(
      await demo.getByRole("tabpanel").getByText("Inspect the preview").count(),
      0,
    );
    await button("View trace").click();
    if (width <= 560) {
      await demo.getByRole("tree", { name: "Execution path" }).waitFor();
      assert.equal(await stats.isVisible(), false);
      await button("Stats").click();
    }
    await stats.waitFor();
    assert.deepEqual(errors, []);
    console.log("Verified the marketing demo at", width);
  }
} finally {
  await browser.close();
}
