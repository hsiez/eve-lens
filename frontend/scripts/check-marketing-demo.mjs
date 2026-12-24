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
  const tour = page.locator(".lens-tour");
  const action = (name) => tour.getByRole("button", { name, exact: true });
  const span = (name) => tour.getByRole("treeitem", { name });
  const checkFit = async () => {
    assert.ok(
      await tour.evaluate((node) => {
        const bounds = node.getBoundingClientRect();
        return (
          bounds.left >= 0 &&
          bounds.right <= window.innerWidth &&
          [
            node,
            ...node.querySelectorAll(
              '[role="treeitem"], pre, header, .eve-lens-trace-path-name-text, button',
            ),
          ].every((element) => element.scrollWidth <= element.clientWidth + 1)
        );
      }),
    );
  };
  for (const [width, height, scale] of [
    [320, 568, 1],
    [390, 664, 1],
    [320, 568, 2],
    [390, 664, 1.5],
    [561, 620, 1],
    [667, 375, 1],
    [768, 820, 1],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto(process.argv[2] ?? "http://127.0.0.1:3000/");
    await page.evaluate(
      (value) => (document.documentElement.style.fontSize = value * 100 + "%"),
      scale,
    );
    await action("View trace").waitFor();
    assert.equal(await demo.count(), 0);
    await checkFit();
    assert.equal(await tour.getByRole("log").getByRole("article").count(), 2);
    await action("View trace").click();
    await span("read_logs").waitFor();
    await checkFit();
    const stats = tour.getByRole("group", { name: "Trace stats" });
    assert.equal(await stats.isVisible(), false);
    if (scale === 1) {
      const first = await span("read_logs").boundingBox();
      assert.ok(first.y - (await tour.boundingBox()).y < 150);
    }
    await action("Details").click();
    await stats.waitFor();
    await checkFit();
    await action("Details").click();
    await span("read_logs").press("ArrowDown");
    assert.ok(
      await span("search").evaluate((node) => node === document.activeElement),
    );
    for (const [name, result] of [
      ["search", "Check service health after the deployment."],
      ["read_logs", "API ready. Health check returned 200 OK."],
      [
        "deployment_verification",
        "Check the rollout, startup logs, and service health.",
      ],
    ]) {
      if (name === "search") await span(name).press("Enter");
      else await span(name).click();
      await action("Copy Input").waitFor();
      assert.equal(await tour.getByRole("tree").count(), 0);
      assert.ok(await action("Copy Output").isVisible());
      assert.ok(
        await tour
          .getByRole("region", { name: "Output", exact: true })
          .getByText(result, { exact: true })
          .isVisible(),
      );
      await checkFit();
      await action("Trace").click();
      assert.ok(
        await span(name).evaluate((node) => node === document.activeElement),
      );
    }
    await action("Back to chat").click();
    await action("View trace").waitFor();
    assert.deepEqual(errors, []);
    console.log("Verified single pane at", width, height, scale);
  }
  for (const width of [1280, 832]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(process.argv[2] ?? "http://127.0.0.1:3000/");
    await demo.locator('tr[data-row-kind="trace"]').first().waitFor();
    await tab("Trace view").click();
    const stats = demo.getByRole("group", { name: "Trace stats" });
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
    await stats.waitFor();
    assert.deepEqual(errors, []);
    console.log("Verified the marketing demo at", width);
  }
} finally {
  await browser.close();
}
