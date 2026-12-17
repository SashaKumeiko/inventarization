// @vitest-environment node
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// Межі шарів і модулів з oxlint.config.ts над навмисними порушеннями в lint/__fixtures__/src
// (ADR-028): `npm run lint` їх пропускає (--ignore-pattern), тут вони лінтуються явно з
// конфігом проєкту. Очікувані помилки — рядок «файл:рядок правило»; решта рядків фікстур —
// дозволені імпорти, на яких помилки бути не повинно.
const root = fileURLToPath(new URL("../..", import.meta.url));
const oxlint = fileURLToPath(new URL("../../node_modules/oxlint/bin/oxlint", import.meta.url));

const imports = "eslint(no-restricted-imports)";
const readonly = "layers(readonly-class-fields)";

const expected = [
  // Корінь композиції імпортують лише main.tsx і тести; composition.ts фіч — лише він.
  `app/App.tsx:1 ${imports}`,
  `app/feature/components/FeatureScreen.tsx:3 ${imports}`,
  `app/feature/components/FeatureScreen.tsx:4 ${imports}`,
  `app/feature/components/FeatureScreen.tsx:7 ${imports}`,
  `app/feature/__tests__/feature.ts:2 ${imports}`,
  // Інший модуль чи фіча — лише через index.ts; index.ts не віддає класів шарів.
  `app/composition/app.ts:4 ${imports}`,
  `app/feature/components/FeatureScreen.tsx:5 ${imports}`,
  `app/feature/viewmodels/FeatureViewModel.ts:2 ${imports}`,
  `app/feature/index.ts:3 ${imports}`,
  `modules/a/index.ts:3 ${imports}`,
  `modules/a/index.ts:4 ${imports}`,
  `modules/a/index.ts:5 ${imports}`,
  `modules/a/types/AType.ts:1 ${imports}`,
  `modules/a/types/__tests__/typeData.ts:1 ${imports}`,
  // Шари: components → viewmodels → stores → (api, mappers, services); consts/ — не шар;
  // services — лише для stores.
  `app/feature/components/FeatureScreen.tsx:6 ${imports}`,
  `modules/a/components/AScreen.tsx:2 ${imports}`,
  `modules/a/components/AScreen.tsx:3 ${imports}`,
  `modules/a/components/AScreen.tsx:4 ${imports}`,
  `modules/a/viewmodels/AViewModel.ts:2 ${imports}`,
  `modules/a/viewmodels/AViewModel.ts:3 ${imports}`,
  `modules/a/viewmodels/AViewModel.ts:4 ${imports}`,
  `modules/a/viewmodels/AViewModel.ts:6 ${imports}`,
  `modules/a/stores/AStore.ts:2 ${imports}`,
  `modules/a/stores/AStore.ts:3 ${imports}`,
  `modules/a/stores/__tests__/fakeApi.ts:2 ${imports}`,
  `modules/a/services/AService.ts:1 ${imports}`,
  `modules/a/services/AService.ts:2 ${imports}`,
  `modules/a/services/AService.ts:3 ${imports}`,
  `modules/a/api/AApi.ts:3 ${imports}`,
  `modules/a/api/AApi.ts:4 ${imports}`,
  `modules/a/consts/aConsts.ts:1 ${imports}`,
  `modules/a/consts/aConsts.ts:2 ${imports}`,
  // Базовий клас із shared/api/ імпортує лише api/ модуля.
  `modules/a/stores/AStore.ts:14 ${imports}`,
  `modules/a/viewmodels/AViewModel.ts:7 ${imports}`,
  `modules/a/components/AScreen.tsx:5 ${imports}`,
  // shared/ не імпортує modules/ і app/.
  `shared/api/BaseApi.ts:2 ${imports}`,
  `shared/utils/decode.ts:2 ${imports}`,
  `shared/ui/Button.tsx:1 ${imports}`,
  // Firebase SDK — у api/, shared/firebase/, Timestamp — у schemas/ і тестах mappers/; effect —
  // у schemas/, mappers/ і shared/utils/.
  `modules/a/viewmodels/AViewModel.ts:5 ${imports}`,
  `modules/a/mappers/AMapper.ts:2 ${imports}`,
  `modules/a/schemas/ASchema.ts:3 ${imports}`,
  `modules/a/api/AApi.ts:2 ${imports}`,
  `modules/a/services/AService.ts:4 ${imports}`,
  // Плагін lint/readonlyFieldsPlugin.ts: змінне поле без `#` — помилка, `#private` — ні.
  `modules/a/stores/AStore.ts:7 ${readonly}`,
  `shared/viewmodel/ViewModel.ts:2 ${readonly}`,
  `shared/api/BaseApi.ts:5 ${readonly}`,
];

interface Diagnostic {
  code: string;
  filename: string;
  labels: { span: { line: number } }[];
}

describe("межі шарів і модулів (oxlint.config.ts)", (): void => {
  it("на фікстурах — рівно очікувані помилки, зокрема від власного плагіна", (): void => {
    const result = spawnSync(
      process.execPath,
      [oxlint, "--config=oxlint.config.ts", "--format=json", "lint/__fixtures__"],
      { cwd: root, encoding: "utf8" },
    );
    const { diagnostics }: { diagnostics: Diagnostic[] } = JSON.parse(result.stdout);
    const found = new Set(
      diagnostics.map(
        ({ filename, labels, code }): string =>
          `${filename.replaceAll("\\", "/").replace("lint/__fixtures__/src/", "")}:${labels[0]?.span.line} ${code}`,
      ),
    );

    // Без помилок плагіна тест не пройде: так видно, що jsPlugin завантажився.
    expect([...found].toSorted()).toEqual(expected.toSorted());
  }, 60_000);
});
