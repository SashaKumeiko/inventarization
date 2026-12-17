/**
 * Генерує іконки PWA з `assets/icon.svg` у `public/` (ADR-016).
 * Запуск: `npm run icons`. Результат комітиться, тож у звичайній збірці скрипт не бере участі.
 *
 * Растеризація — `@resvg/resvg-wasm`: WebAssembly без нативних модулів, які може
 * заблокувати Windows Smart App Control (див. ADR-013).
 */
import { readFile, writeFile } from "node:fs/promises";
import { initWasm, Resvg } from "@resvg/resvg-wasm";

const root = new URL("../", import.meta.url);
const sourceUrl = new URL("assets/icon.svg", root);
const publicUrl = new URL("public/", root);

/** Сторона квадрата `viewBox` у `assets/icon.svg`. */
const SOURCE_SIZE = 512;
/** Радіус заокруглення для іконки `any` і favicon (≈22% сторони, як у системних іконок). */
const ANY_CORNER_RADIUS = 112;

interface IconTarget {
  file: string;
  size: number;
  rounded: boolean;
}

// Maskable і apple-touch-icon — квадрат на весь розмір: форму вирізає система,
// а iOS заливає прозорі пікселі чорним. Іконки `any` мають власне заокруглення.
const targets: readonly IconTarget[] = [
  { file: "pwa-192x192.png", size: 192, rounded: true },
  { file: "pwa-512x512.png", size: 512, rounded: true },
  { file: "maskable-icon-512x512.png", size: 512, rounded: false },
  { file: "apple-touch-icon-180x180.png", size: 180, rounded: false },
];

/** Обгортає вміст квадратної іконки в кліп із заокругленими кутами. */
function toRoundedSvg(svg: string): string {
  const match = /^([\s\S]*?<svg[^>]*>)([\s\S]*)(<\/svg>\s*)$/.exec(svg);
  if (!match) {
    throw new Error("assets/icon.svg: не вдалося знайти кореневий елемент <svg>");
  }
  const [, open, body, close] = match;
  const clip = `<clipPath id="corner"><rect width="${SOURCE_SIZE}" height="${SOURCE_SIZE}" rx="${ANY_CORNER_RADIUS}"/></clipPath>`;
  return `${open}${clip}<g clip-path="url(#corner)">${body}</g>${close}`;
}

function renderPng(svg: string, size: number): Uint8Array {
  const resvg = new Resvg(svg, { fitTo: { mode: "width", value: size } });
  return resvg.render().asPng();
}

await initWasm(readFile(new URL(import.meta.resolve("@resvg/resvg-wasm/index_bg.wasm"))));

// Коментарі джерела (опис для того, хто редагує іконку) у готових файлах не потрібні.
const source = (await readFile(sourceUrl, "utf8")).replaceAll(/\s*<!--[\s\S]*?-->/g, "");
const roundedSvg = toRoundedSvg(source);

await writeFile(new URL("favicon.svg", publicUrl), roundedSvg);
for (const { file, size, rounded } of targets) {
  await writeFile(new URL(file, publicUrl), renderPng(rounded ? roundedSvg : source, size));
}

process.stdout.write(
  `Іконки збережено в public/: favicon.svg, ${targets.map((t): string => t.file).join(", ")}\n`,
);
