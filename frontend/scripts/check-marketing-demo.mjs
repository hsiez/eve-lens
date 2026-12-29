import assert from "node:assert/strict";
import axe from "axe-core";
import { chromium } from "playwright";

const browser = await chromium.launch({ executablePath: process.env.CHROME });
try {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const demo = page.locator(".eve-lens-demo:visible");
  const button = (name) => demo.getByRole("button", { name, exact: true });
  const tab = (name) => demo.getByRole("tab", { name, exact: true });
  const video = page.locator(".eve-lens-demo-section video");
  for (const width of [320, 390, 561, 831]) {
    await page.setViewportSize({ width, height: 720 });
    await page.goto(process.argv[2] ?? "http://127.0.0.1:3000/");
    await video.waitFor();
    assert.equal(await demo.count(), 0);
    const videoFrame = await video.evaluate((clip) => {
      const section = clip
        .closest(".eve-lens-demo-section")
        .getBoundingClientRect();
      const video = clip.getBoundingClientRect();
      return Math.max(
        Math.abs(section.width - video.width),
        Math.abs(section.height - video.height),
      );
    });
    assert.ok(
      videoFrame < 1,
      "The mobile video must fill its borderless frame",
    );
    const libraries = page.getByRole("img", { name: "eve and Lens overlap" });
    const card = page.getByRole("figure").filter({ has: libraries });
    const illustration = await libraries.boundingBox();
    const bounds = await card.boundingBox();
    assert.ok(
      illustration.x > bounds.x &&
        illustration.x + illustration.width < bounds.x + bounds.width,
      `Shared libraries diagram must fit inside the card at ${width}px`,
    );
    const artwork = await libraries.evaluate((svg) => {
      const frame = svg.getBoundingClientRect();
      return [...svg.querySelectorAll("rect, text")].map((part) => {
        const rect = part.getBoundingClientRect();
        return {
          name: part.textContent || "overlap",
          inside:
            rect.left >= frame.left &&
            rect.right <= frame.right &&
            rect.top >= frame.top &&
            rect.bottom <= frame.bottom &&
            rect.width > 0 &&
            rect.height > 0,
        };
      });
    });
    assert.deepEqual(
      artwork.filter((part) => part.inside).map((part) => part.name),
      ["overlap", "eve", "Lens"],
      `Shared diagram must show its overlap and labels at ${width}px`,
    );
    const box = await video.boundingBox();
    assert.ok(box.x >= 0 && box.x + box.width <= width);
    assert.ok(Math.abs(box.width / box.height - 0.8) < 0.01);
    assert.ok(
      await video.evaluate(
        (node) =>
          node.paused &&
          !node.autoplay &&
          !node.controls &&
          node.playsInline &&
          node.loop,
      ),
    );
  }
  const playback = page.getByRole("button", {
    name: "Play or pause Lens demo",
  });
  await playback.click();
  await page.waitForFunction(
    () => document.querySelector("video").currentTime > 0,
  );
  await playback.press("Space");
  assert.ok(await video.evaluate((node) => node.paused));
  await page.emulateMedia({ reducedMotion: "no-preference" });
  for (const [width, height] of [
    [390, 720],
    [740, 390],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto(process.argv[2] ?? "http://127.0.0.1:3000/");
    await video.waitFor();
    const center = () =>
      video.evaluate((node) => node.scrollIntoView({ block: "center" }));
    const partial = () =>
      video.evaluate((node) => {
        const rect = node.getBoundingClientRect();
        window.scrollBy(0, rect.top + rect.height / 2);
      });
    const waitForPlayback = () =>
      page.waitForFunction(() => {
        const clip = document.querySelector(".eve-lens-demo-section video");
        return clip?.muted && clip.currentTime > 0 && !clip.paused;
      });
    await partial();
    await page.waitForFunction(
      () => document.querySelector("video").readyState >= 1,
    );
    assert.ok(
      await video.evaluate(
        (node) => node.paused && node.currentTime === 0 && !node.autoplay,
      ),
    );
    await center();
    await waitForPlayback();
    await video.evaluate((node) => {
      node.currentTime = 12;
    });
    await partial();
    await page.waitForFunction(() => {
      const clip = document.querySelector(".eve-lens-demo-section video");
      return clip.paused && clip.currentTime === 0;
    });
    await center();
    await waitForPlayback();
    assert.ok(await video.evaluate((node) => node.currentTime < 1));
    await playback.click();
    await partial();
    await page.waitForFunction(
      () => document.querySelector("video").currentTime === 0,
    );
    await center();
    await video.evaluate(
      (node) =>
        new Promise((resolve) => {
          const observer = new IntersectionObserver(
            ([entry]) => {
              if (entry.intersectionRatio < 1) return;
              observer.disconnect();
              resolve();
            },
            { threshold: 1 },
          );
          observer.observe(node);
        }),
    );
    assert.ok(await video.evaluate((node) => node.paused));
  }
  const phone = await browser.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 844, height: 390 },
  });
  await phone.addInitScript(() => {
    document.addEventListener("DOMContentLoaded", () => {
      document.documentElement.style.setProperty("--site-safe-bottom", "34px");
      window.dispatchEvent(new Event("resize"));
    });
  });
  await phone.goto(process.argv[2] ?? "http://127.0.0.1:3000/");
  const landscape = phone.locator(".eve-lens-demo-section video");
  await landscape.evaluate((clip) => clip.scrollIntoView({ block: "center" }));
  await phone.waitForFunction(
    () => document.querySelector("video").currentTime > 0,
  );
  await landscape.evaluate((clip) => {
    window.scrollBy(
      0,
      clip.getBoundingClientRect().bottom - (window.innerHeight - 16),
    );
  });
  await phone.waitForFunction(() => {
    const clip = document.querySelector("video");
    return clip.paused && clip.currentTime === 0;
  });
  const frame = await landscape.boundingBox();
  assert.ok(frame.y >= 0 && frame.y + frame.height <= 390);
  await phone.close();

  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const width of [1280, 832]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(process.argv[2] ?? "http://127.0.0.1:3000/");
    await demo.locator('tr[data-row-kind="trace"]').first().waitFor();
    assert.equal(await video.count(), 0);
    const insets = await demo.evaluate((node) => {
      const frame = node.closest(".eve-lens-demo-section");
      const panel = node.querySelector(
        ".eve-lens-workbench-tab-panel:not([hidden])",
      );
      const active = node.querySelector(
        ".eve-lens-workbench-tab:has([data-active])",
      );
      const outer = frame.getBoundingClientRect();
      const inner = panel.getBoundingClientRect();
      const style = getComputedStyle(frame);
      return {
        left: inner.left - outer.left - frame.clientLeft,
        right: outer.right - inner.right - frame.clientLeft,
        top: active.getBoundingClientRect().top - outer.top - frame.clientTop,
        bottom: outer.bottom - inner.bottom - frame.clientTop,
        radius: parseFloat(style.borderBottomLeftRadius),
        innerRadius: parseFloat(getComputedStyle(panel).borderBottomLeftRadius),
        border: frame.clientLeft,
      };
    });
    for (const edge of ["top", "right", "bottom", "left"]) {
      assert.ok(
        Math.abs(insets[edge] - 24) < 1,
        `Uneven demo inset at ${width}px on ${edge}`,
      );
    }
    if (insets.border) {
      assert.equal(
        insets.radius,
        insets.innerRadius + insets.left + insets.border,
      );
    } else {
      assert.equal(insets.radius, 0);
    }
    await tab("Trace view").click();
    const stats = demo.getByRole("group", { name: "Trace stats" });
    await stats.waitFor();
    await demo
      .getByRole("heading", { name: "Can you verify the deployment?" })
      .waitFor();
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

  const copy = page.getByRole("button", { name: "Copy command" });
  const command = page.locator(".eve-lens-command");
  const confirmation = page.locator(".eve-lens-launch-copy[data-copied]");
  const hasHighlight = () =>
    command.evaluate(
      (node) => getComputedStyle(node, "::after").content !== "none",
    );
  const hasSweep = () =>
    command.evaluate(
      (node) => node.getAnimations({ subtree: true }).length > 0,
    );
  await page.evaluate(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: {
        async writeText(value) {
          if (window.rejectCopy) throw new Error("Clipboard unavailable");
          window.copiedCommand = value;
        },
      },
    });
  });
  for (const reducedMotion of ["reduce", "no-preference"]) {
    await page.emulateMedia({ reducedMotion });
    const bounds = await command.boundingBox();
    await copy.click();
    await confirmation.waitFor();
    assert.ok(await hasHighlight());
    assert.equal(
      await page.evaluate(() => window.copiedCommand),
      await command.textContent(),
    );
    assert.equal(await hasSweep(), reducedMotion === "no-preference");
    assert.deepEqual(await command.boundingBox(), bounds);
    await confirmation.waitFor({ state: "detached" });
    assert.equal(await hasHighlight(), false);
  }
  await page.evaluate(() => {
    window.rejectCopy = true;
  });
  await copy.click();
  await page.getByText("Copy failed. Try again.").waitFor();
  assert.equal(await hasHighlight(), false);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
