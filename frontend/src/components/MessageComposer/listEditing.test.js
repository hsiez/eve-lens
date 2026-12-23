import { expect, test } from "vitest";
import { listEdit } from "./listEditing";

function edit(text, action = "Enter", start = text.length) {
  return listEdit({ text, start, end: start }, action);
}

test.each([
  ["- item", "- "],
  ["* item", "* "],
  ["+ item", "+ "],
  ["9. item", "10. "],
  ["12) item", "13) "],
  ["- [ ] task", "- [ ] "],
  ["- [X] task", "- [ ] "],
  ["  2. [[tool:read_file]]", "  3. "],
])("continues %s with its Markdown marker", (text, marker) => {
  const next = text + "\n" + marker;
  expect(edit(text)).toEqual({
    text: next,
    start: next.length,
    end: next.length,
  });
  expect(edit(next).text).toBe(text + "\n");
});

test.each([
  "1.5",
  "1.no space",
  "- - -",
  "plain text",
  "    - code",
  "```sh\n- example",
  "~~~\n1. code",
])("leaves %s alone", (text) => {
  expect(edit(text)).toBeUndefined();
  expect(edit(text, "Tab")).toBeUndefined();
});

test("splitting a list and removing its marker preserves the suffix and cursor", () => {
  const split = edit("1. firstsecond", "Enter", 8);
  expect(split.text).toBe("1. first\n2. second");
  expect(listEdit(split, "Backspace")).toEqual({
    text: "1. first\nsecond",
    start: 9,
    end: 9,
  });
});

test("Tab can leave the field once indentation reaches the previous item's content", () => {
  const text = "- one\n- two";
  const nested = edit(text, "Tab");
  expect(nested.text).toBe("- one\n  - two");
  expect(listEdit(nested, "Tab")).toBeUndefined();
  expect(listEdit(nested, "outdent").text).toBe(text);
  expect(edit(text, "outdent")).toBeUndefined();
});

test("Enter advances an initial empty number and exits a blank continuation", () => {
  const next = edit("1. ", "numberedEnter");
  expect(next.text).toBe("1. \n2. ");
  expect(listEdit(next, "numberedEnter").text).toBe("1. \n");
  expect(edit("9) done", "numberedEnter").text).toBe("9) done\n10) ");
  expect(edit("- done", "numberedEnter")).toBeUndefined();
  expect(edit("~~~\n1. code", "numberedEnter")).toBeUndefined();
});

test("Enter inside a number inserts a line before it instead of sending", () => {
  expect(edit("1. draft", "numberedEnter", 0)).toEqual({
    text: "\n1. draft",
    start: 1,
    end: 1,
  });
});
