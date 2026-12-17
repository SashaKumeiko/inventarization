/**
 * Запуск Vitest з літерою диска у верхньому регістрі (`npm run test`, `npm run test:rules`; ADR-014).
 *
 * На Windows npm запускає Vitest шляхом у регістрі поточної папки: з `c:\repos\…` Vitest
 * завантажується як `file:///c:/…`, а `import "vitest"` у тестах Vite розв'язує як `file:///C:/…`.
 * Node.js кешує модулі за URL, тож це два різні екземпляри Vitest, і кожен файл падає з
 * «Vitest failed to find the current suite». Тут шлях до Vitest і робоча папка (її успадковують
 * воркери) нормалізуються до `C:`, як у Vite.
 */
import { fileURLToPath, pathToFileURL } from "node:url";

const upperDrive = (path: string): string =>
  path.replace(/^[a-z]:/, (drive: string): string => drive.toUpperCase());

process.chdir(upperDrive(process.cwd()));
const cli = fileURLToPath(new URL("../node_modules/vitest/vitest.mjs", import.meta.url));
await import(pathToFileURL(upperDrive(cli)).href);
