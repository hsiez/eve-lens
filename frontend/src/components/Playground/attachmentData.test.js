import { expect, test } from "vitest";
import {
  attachmentKind,
  attachmentPreviewsByTurn,
  cacheSentAttachments,
} from "./attachmentData";

test.each([
  ["src/Main.KT", "application/octet-stream"],
  ["main.php", "text/plain"],
  ["script.lua", undefined],
  ["build.gradle.kts", "text/plain"],
  ["ops/Dockerfile.dev", "text/plain"],
  ["ops\\Makefile", "application/octet-stream"],
  ["CMakeLists.txt", "text/plain"],
  ["source", "TEXT/JAVASCRIPT; charset=utf-8"],
  [undefined, "text/x-python"],
  ["response", "application/problem+json"],
])("recognizes source from %s or its MIME type %s", (filename, mediaType) => {
  expect(attachmentKind({ filename, mediaType })).toBe("code");
});

test.each([
  ["notes.txt", "text/plain", "text"],
  ["usage.csv", "application/octet-stream", "text"],
  ["diagram.svg", "image/svg+xml", undefined],
  ["archive.zip", "application/zip", "archive"],
  ["song.mp3", "audio/mpeg", "audio"],
  ["movie.mp4", "video/mp4", "video"],
  ["snapshot.bin", "application/octet-stream", undefined],
  ["report.js", "application/pdf", "pdf"],
  ["photo.jpg", "application/octet-stream", "image"],
  ["image.sh", "image/png", "image"],
  [
    "report.rb",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "word",
  ],
])("keeps %s with MIME type %s in category %s", (filename, mediaType, kind) => {
  expect(attachmentKind({ filename, mediaType })).toBe(kind);
});

test("only a unique delivery can identify local previews by turn", () => {
  const files = [new Uint8Array([1])];
  const cache = new Map([["sent:user", files]]);
  const parts = [{ type: "file", filename: "report.pdf" }];
  const sent = { deliveryId: "sent", turnId: "a", parts };
  const other = { deliveryId: "other", turnId: "b", parts };
  const previews = attachmentPreviewsByTurn(cache, [sent, other]);
  expect(previews.get("a")).toBe(files);
  expect(previews.get("b")).toBeUndefined();
  expect(
    attachmentPreviewsByTurn(cache, [sent, { ...other, turnId: "a" }]).get("a"),
  ).toBeUndefined();
});

test("preview eviction keeps the latest files at their original part indexes across deliveries", () => {
  const file = { type: "file", data: new Uint8Array(8 * 1024 * 1024) };
  const stamp = { type: "file", data: new Uint8Array([1]) };
  const caption = { type: "text", text: "Review" };
  const first = cacheSentAttachments(new Map(), "first", [
    stamp,
    caption,
    file,
    file,
    file,
  ]);
  const previews = first.get("first:user");
  expect(previews.map((item) => item?.byteLength)).toEqual([
    undefined,
    undefined,
    file.data.length,
    file.data.length,
    file.data.length,
  ]);
  const second = cacheSentAttachments(first, "second", [stamp]);
  expect(second.get("first:user").map((item) => item?.byteLength)).toEqual([
    undefined,
    undefined,
    undefined,
    file.data.length,
    file.data.length,
  ]);
  expect(second.get("second:user")[0][0]).toBe(1);
  expect(previews[2].byteLength).toBe(file.data.length);
});
