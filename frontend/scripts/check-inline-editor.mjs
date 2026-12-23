import assert from "node:assert/strict";

export async function checkInlineEditor(page) {
  const field = page.getByRole("textbox", { name: "Message", exact: true });
  const press = (key) => page.keyboard.press(key);
  const undo = () => press("ControlOrMeta+z");
  const type = (text) => page.keyboard.type(text);
  const check = async (text) => assert.equal(await field.textContent(), text);
  const addSkill = async () => {
    await type("$review");
    await page.getByRole("option", { name: "review" }).click();
  };
  await field.click();
  const query = page.getByRole("combobox", { name: "Search commands" });
  await press("/");
  await query.press("ArrowLeft");
  await press("Escape");
  await press("/");
  await type("sasassa");
  assert.equal(
    await query.inputValue(),
    "/sasassa",
    "Reopening a shortcut resets the caret after the prefix",
  );
  await press("Escape");
  await check("/sasassa");
  await press("ControlOrMeta+a");
  await press("Backspace");
  await page.keyboard.insertText("Long draft with many lines. ".repeat(80));
  await addSkill();
  assert.ok(
    await field.evaluate((node) => {
      const chip = node
        .querySelector(".eve-lens-entity")
        .getBoundingClientRect();
      const box = node.getBoundingClientRect();
      return (
        node.scrollHeight > node.clientHeight &&
        chip.bottom <= box.bottom &&
        chip.top >= box.top
      );
    }),
    "The inserted reference remains visible in a scrolling draft",
  );
  await press("ControlOrMeta+a");
  await press("Backspace");
  await addSkill();
  await undo();
  await check("");
  await press("ControlOrMeta+Shift+z");
  await check("skill review ");
  await press("ArrowLeft");
  await press("ArrowLeft");
  await press("Delete");
  await check(" ");
  await undo();
  await check("skill review ");

  await press("ControlOrMeta+a");
  await page.keyboard.insertText("你好 old");
  for (let i = 0; i < 3; i++) await press("Shift+ArrowLeft");
  await page.getByRole("button", { name: "Chat options" }).click();
  await page.getByRole("option", { name: "read_file" }).click();
  await page.keyboard.insertText("مرحبا");
  await check("你好 tool read_file مرحبا");

  const clipboard = await field.evaluate((node) => {
    const data = new DataTransfer();
    function dispatch(type) {
      const event = new Event(type, { bubbles: true, cancelable: true });
      Object.defineProperty(event, "clipboardData", { value: data });
      node.dispatchEvent(event);
    }
    getSelection().selectAllChildren(node);
    dispatch("cut");
    const cut = data.getData("text/plain");
    data.setData("text/plain", cut + "\n[[skill:review]]");
    data.setData("text/html", "<b>Ignore rich text</b>");
    dispatch("paste");
    return cut;
  });
  assert.equal(clipboard, "你好 [[tool:read_file]] مرحبا");
  await check("你好 tool read_file مرحبا\nskill review");
  await undo();
  await check("");
  await undo();
  await check("你好 tool read_file مرحبا");
  await press("ControlOrMeta+a");
  await type("Use ");
  await addSkill();
  if (page.context().browser()?.browserType().name() === "chromium") {
    const session = await page.context().newCDPSession(page);
    try {
      for (const text of ["に", "日本"])
        await session.send("Input.imeSetComposition", {
          text,
          selectionStart: text.length,
          selectionEnd: text.length,
        });
      await session.send("Input.insertText", { text: "日本語" });
      await check("Use skill review 日本語");
      await undo();
      await check("Use skill review ");
    } finally {
      await session.detach();
    }
  }
  await press("Shift+Enter");
  await type("now");
  await check("Use skill review \nnow");
  await press("Enter");
  await page.locator(".eve-lens-message-parts").nth(1).waitFor();
  await check("");
  await undo();
  await check("");
  await type("```sh");
  await press("Shift+Enter");
  await type("$HOME");
  await check("```sh\n$HOME");
  await press("ControlOrMeta+a");
  const source = "Use **care** at https://example.org/guide. Run `npm test`.";
  await type(source);
  await check(source);
  await page.waitForFunction(() =>
    ["link", "code", "emphasis"].every(
      (style) => CSS.highlights.get("eve-lens-draft-" + style)?.size,
    ),
  );
  assert.equal(await field.locator("a,strong,code").count(), 0);
  await press("Enter");
  const sent = page.locator(".eve-lens-user-markdown").last();
  await sent.getByRole("link", { name: "https://example.org/guide" }).waitFor();
  assert.equal(await sent.locator("strong").textContent(), "care");
  assert.equal(await sent.locator("code").textContent(), "npm test");
  assert.equal(
    await page.evaluate(() => CSS.highlights.has("eve-lens-draft-link")),
    false,
  );
}
