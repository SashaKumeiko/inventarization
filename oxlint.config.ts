import { defineConfig, type OxlintOverride } from "oxlint";

// Межі шарів і модулів (ADR-019). Опції no-restricted-imports в override замінюють
// верхньорівневі, а з кількох override для файлу діє останній. Тому повний набір для кожного
// override збирає restrictImports(), а порядок overrides важливий.
type Pattern = { group?: string[]; regex?: string; message: string };

const noManualMemo = {
  name: "react",
  importNames: ["default", "useMemo", "useCallback", "memo"],
  message:
    "Мемоізацію робить React Compiler: без useMemo, useCallback, memo і default-імпорту React (CLAUDE.md, «React 19»; ADR-013).",
};
const otherFeature = {
  regex: "^(\\.\\./)+([^./][^/]*/)+(api|stores|viewmodels|components)/",
  message:
    "Інший модуль чи фіча app/ імпортується лише через свій index.ts (CLAUDE.md, «Структура»).",
};
// Будь-який файл іншого модуля, крім index.ts (ADR-025). Glob рахує шлях від файлу: з app/ і
// тестів — …/modules/<модуль>/, з шару, types/ чи consts/ модуля — ../../<модуль>/, з index.ts —
// ../<модуль>/. [!.]* пропускає шлях до shared/ (../../../shared/).
const otherModuleMessage =
  "Інший модуль імпортується лише через свій index.ts (CLAUDE.md, «Структура»; ADR-025).";
const toModuleFile = {
  group: ["**/modules/*/**", "!**/modules/*/index.ts"],
  message: otherModuleMessage,
};
const otherModule = (up: string): Pattern => ({
  group: [`${up}[!.]*/**`, `!${up}*/index.ts`],
  message: otherModuleMessage,
});
const toApp = {
  regex: "^(\\.\\./)+app/",
  message:
    "Модулі й shared/ не імпортують app/: це app/ залежить від них (CLAUDE.md, «Структура»).",
};
const toModules = {
  regex: "^(\\.\\./)+modules/",
  message: "shared/ не імпортує modules/: це модулі залежать від shared/ (CLAUDE.md, «Структура»).",
};
const firebase = {
  group: ["firebase", "firebase/**", "@firebase/**", "virtual:pwa-register"],
  message:
    "Firebase SDK і virtual:pwa-register імпортуються лише в api/ і shared/firebase/ (CLAUDE.md, «Шари модуля»).",
};
const components = {
  group: ["**/stores/**", "**/api/**"],
  message: "Компонент не імпортує stores і api: усе бере з viewmodel (CLAUDE.md, «Шари модуля»).",
};
const viewmodels = {
  group: ["**/api/**", "**/components/**"],
  message: "Viewmodel не імпортує api і components: дані бере зі store (CLAUDE.md, «Шари модуля»).",
};
const stores = {
  group: ["**/viewmodels/**", "**/components/**"],
  message: "Store не імпортує viewmodels і components (CLAUDE.md, «Шари модуля»).",
};
const api = {
  group: ["**/stores/**", "**/viewmodels/**", "**/components/**"],
  message: "api/ не імпортує stores, viewmodels і components (CLAUDE.md, «Шари модуля»).",
};

// types/ і consts/ модуля — не шар: їх імпортує будь-який шар модуля, а вони шарів не імпортують.
const typesConsts = {
  group: ["**/api/**", "**/stores/**", "**/viewmodels/**", "**/components/**"],
  message:
    "types/ і consts/ не імпортують шари: це шари залежать від них (CLAUDE.md, «Структура»; ADR-025).",
};

const restrictImports = (...patterns: Pattern[]): OxlintOverride["rules"] => ({
  "no-restricted-imports": [
    "error",
    { paths: [noManualMemo], patterns: [...patterns, otherFeature, toModuleFile, toApp] },
  ],
});

export default defineConfig({
  plugins: ["typescript", "react", "jsx-a11y", "import", "unicorn", "vitest", "oxc"],
  categories: { correctness: "error", suspicious: "warn" },
  options: { typeAware: true, denyWarnings: true },
  rules: {
    "typescript/no-floating-promises": "error",
    "typescript/no-misused-promises": "error",
    "typescript/no-explicit-any": "error", // REQ-TECH-11

    "react/rules-of-hooks": "error",
    "react/exhaustive-deps": "error",
    "react/hooks": "error",

    "react/error-boundaries": "error",
    "react/globals": "error",
    "react/immutability": "error",
    "react/incompatible-library": "error",
    "react/preserve-manual-memoization": "error",
    "react/purity": "error",
    "react/refs": "error",
    "react/set-state-in-effect": "error",
    "react/set-state-in-render": "error",
    "react/static-components": "error",
    "react/unsupported-syntax": "error",
    "react/use-memo": "error",
    "react/void-use-memo": "error",

    // Новий JSX-трансформ (tsconfig "jsx": "react-jsx") не потребує React в області видимості.
    "react/react-in-jsx-scope": "off",

    // Глобальні стилі теми підключаються імпортом без змінної (src/main.tsx, ADR-015).
    // Для інших модулів імпорт без змінної, як і раніше, дає попередження.
    "import/no-unassigned-import": ["warn", { allow: ["**/*.css"] }],

    ...restrictImports(firebase),
  },
  overrides: [
    { files: ["**/components/**"], rules: restrictImports(firebase, components) },
    { files: ["**/viewmodels/**"], rules: restrictImports(firebase, viewmodels) },
    { files: ["**/stores/**"], rules: restrictImports(firebase, stores) },
    // Тут Firebase SDK дозволено (тестам правил — firebase і @firebase/rules-unit-testing, ADR-017).
    { files: ["**/api/**", "tests/rules/**"], rules: restrictImports(api) },
    // Ті самі шари в модулях — з межею модулів (ADR-025); types/, consts/ і index.ts — окремо.
    {
      files: ["src/modules/*/components/**"],
      rules: restrictImports(firebase, components, otherModule("../../")),
    },
    {
      files: ["src/modules/*/viewmodels/**"],
      rules: restrictImports(firebase, viewmodels, otherModule("../../")),
    },
    {
      files: ["src/modules/*/stores/**"],
      rules: restrictImports(firebase, stores, otherModule("../../")),
    },
    { files: ["src/modules/*/api/**"], rules: restrictImports(api, otherModule("../../")) },
    {
      files: ["src/modules/*/types/**", "src/modules/*/consts/**"],
      rules: restrictImports(firebase, typesConsts, otherModule("../../")),
    },
    { files: ["src/modules/*/*"], rules: restrictImports(firebase, otherModule("../")) },
    { files: ["src/shared/**"], rules: restrictImports(firebase, toModules) },
    { files: ["src/shared/firebase/**"], rules: restrictImports(toModules) },
    {
      // Тести правил перевіряють результат через assertFails/assertSucceeds з
      // @firebase/rules-unit-testing: це теж перевірки, а не тест без assertions (ADR-017).
      files: ["tests/rules/**"],
      rules: {
        "vitest/expect-expect": [
          "error",
          { assertFunctionNames: ["expect", "assertFails", "assertSucceeds"] },
        ],
      },
    },
  ],
});
