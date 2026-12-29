import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";

const { chromium } = createRequire(
  new URL("../frontend/package.json", import.meta.url),
)("playwright");
const data = async (path, type) =>
  "data:" + type + ";base64," + (await readFile(path, "base64"));
const logo = await data("../website/app/wordmark-linked.woff2", "font/woff2");
const mono = await data(
  "../website/node_modules/@fontsource-variable/geist-mono/files/geist-mono-latin-wght-normal.woff2",
  "font/woff2",
);
const trace = await data("public/trace.png", "image/png");

const browser = await chromium.launch({ executablePath: process.env.CHROME });
try {
  const page = await browser.newPage({
    viewport: { width: 1200, height: 630 },
  });
  await page.setContent(`<!doctype html><style>
    @font-face { font-family: Lens; src: url(${logo}); }
    @font-face { font-family: Mono; src: url(${mono}); }
    body { background: #1b1b1b; margin: 0; color: #efefef; overflow: hidden; }
    main { position: absolute; left: 60px; top: 116px; font: 106px/1 Lens; }
    h1 { font: 50px/1.07 Arial; letter-spacing: -2px; margin: 33px 0 50px; }
    code { display: block; font: 26px Mono; color: #dedede; }
    span { color: #888; }
    figure { position: absolute; margin: 0; inset: 62px -55px 62px 555px; overflow: hidden; border: 2px solid #444; border-radius: 16px; }
    img { width: 1070px; transform: translateY(-50px); }
  </style>
  <main>LENS<h1>The local GUI<br>for eve agents.</h1><code><span>$</span> npx h5-lens@next</code></main>
  <figure><img src="${trace}" alt=""></figure>`);
  await page.evaluate(async () => {
    await globalThis.document.fonts.ready;
    await globalThis.document.querySelector("img").decode();
  });
  await page.screenshot({ path: "../website/public/lens-social.png" });
} finally {
  await browser.close();
}
