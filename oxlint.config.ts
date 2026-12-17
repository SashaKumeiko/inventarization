import { defineConfig, type OxlintOverride } from "oxlint";

// Межі шарів і модулів (ADR-019, ADR-027, ADR-028); перевіряє lint/__tests__/boundaries.test.ts.
// Опції no-restricted-imports в override замінюють верхньорівневі, а з кількох override для
// файлу діє останній. Тому кожен override отримує повний набір від restrictImports(), а порядок
// overrides важливий. Виняток "!…" з group знімає з імпорту всі заборони набору, зокрема regex,
// тож винятки — лише там, де інших заборон для цих шляхів немає.
type Pattern = { group?: string[]; regex?: string; allowTypeImports?: boolean; message: string };

/** Глибина файлу від кореня модуля, `shared/` чи фічі `app/`: файл папки — 1, тест у `__tests__/` — 2. */
type Depth = 1 | 2;
const up = (depth: number): string => "../".repeat(depth);

const noManualMemo = {
  name: "react",
  importNames: ["default", "useMemo", "useCallback", "memo"],
  message:
    "Мемоізацію робить React Compiler: без useMemo, useCallback, memo і default-імпорту React (CLAUDE.md, «React 19»; ADR-013).",
};

// Шлях угору в шар іншої папки. Тест у __tests__/ на рівень глибший, тож для нього потрібен
// ще один "../": інакше імпорт власного шару фічі з тесту виглядав би як чужий.
const otherFeature = (depth: Depth): Pattern => ({
  regex: `^${depth === 2 ? "\\.\\./" : ""}(\\.\\./)+([^./][^/]*/)+(api|stores|viewmodels|components|mappers|services)/`,
  message:
    "Інший модуль чи фіча app/ імпортується лише через свій index.ts (CLAUDE.md, «Структура»).",
});
// Будь-який файл іншого модуля, крім index.ts, а для кореня композиції — й composition.ts
// (ADR-025, ADR-028). Glob рахує шлях від файлу: з app/ і тестів — …/modules/<модуль>/, з папки
// модуля — ../../<модуль>/, з її __tests__/ — ../../../, з index.ts — ../<модуль>/. [!.]*
// пропускає шлях до shared/.
const otherModuleMessage =
  "Інший модуль імпортується лише через свій index.ts (CLAUDE.md, «Структура»; ADR-025).";
const toModuleFile = (composition: boolean): Pattern => ({
  group: [
    "**/modules/*/**",
    "!**/modules/*/index.ts",
    ...(composition ? ["!**/modules/*/composition.ts"] : []),
  ],
  message: otherModuleMessage,
});
const otherModule = (prefix: string): Pattern => ({
  group: [`${prefix}[!.]*/**`, `!${prefix}*/index.ts`],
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
// composition.ts модуля чи фічі (класи для зв'язування) і сам корінь композиції (ADR-028).
const compositionEntry = {
  regex: "(^|/)composition\\.ts$",
  message:
    "composition.ts модуля чи фічі імпортує лише корінь композиції app/composition; решта — через index.ts (CLAUDE.md, «Структура»; ADR-028).",
};
const appComposition = {
  regex: "(^|/)composition/",
  message:
    "Корінь композиції app/composition імпортують лише src/main.tsx і тести (CLAUDE.md, «Структура»; ADR-028).",
};
const firebaseMessage =
  "Firebase SDK і virtual:pwa-register імпортуються лише в api/ і shared/firebase/, firebase/firestore — ще й у schemas/ і тестах mappers/ (Timestamp) (CLAUDE.md, «Шари модуля»; ADR-027).";
const firebase = {
  group: ["firebase", "firebase/**", "@firebase/**", "virtual:pwa-register"],
  message: firebaseMessage,
};
const firebaseExceptFirestore = { ...firebase, group: [...firebase.group, "!firebase/firestore"] };
const effect = {
  group: ["effect", "effect/**"],
  message:
    "Effect Schema імпортується лише в schemas/, mappers/ і shared/utils/ (CLAUDE.md, «Стек»; ADR-027).",
};

// Шари: components → viewmodels → stores → (api, mappers, services) (ADR-027).
const components = {
  group: [
    "**/stores/**",
    "**/api/**",
    "**/mappers/**",
    "**/services/**",
    "**/dto/**",
    "**/schemas/**",
  ],
  message:
    "Компонент не імпортує stores, api, mappers, services, dto і schemas: усе бере з viewmodel (CLAUDE.md, «Шари модуля»).",
};
// Компонент отримує viewmodel лише через useViewModel; контейнер створює корінь композиції в app/
// (ADR-028). Тест компонента сам передає підмінений контейнер.
const container = {
  group: ["**/shared/viewmodel/ViewModelContainer.ts"],
  message:
    "Компонент бере viewmodel через useViewModel(XxxViewModel), а не з контейнера (CLAUDE.md, «Шари модуля»; ADR-028).",
};
const viewmodels = {
  group: [
    "**/api/**",
    "**/components/**",
    "**/mappers/**",
    "**/services/**",
    "**/dto/**",
    "**/schemas/**",
  ],
  message:
    "Viewmodel не імпортує api, mappers, services, dto, schemas і components: дані й дії бере зі store (CLAUDE.md, «Шари модуля»).",
};
// Viewmodel отримує store в конструкторі від кореня композиції (ADR-028). Тест viewmodel створює
// справжній store, тож імпортує його як значення.
const viewmodelStores: Pattern = {
  group: ["**/stores/**"],
  allowTypeImports: true,
  message:
    "Viewmodel імпортує store лише як тип (`import type`): екземпляр передає корінь композиції в app/ (CLAUDE.md, «Шари модуля»; ADR-028).",
};
const stores = {
  group: ["**/viewmodels/**", "**/components/**", "**/schemas/**"],
  message:
    "Store не імпортує viewmodels, components і schemas (схеми — через маппер) (CLAUDE.md, «Шари модуля»; ADR-027).",
};
const services = {
  group: ["**/stores/**", "**/viewmodels/**", "**/components/**", "**/schemas/**"],
  message:
    "Service не імпортує viewmodels, components і schemas (схеми — через маппер) (CLAUDE.md, «Шари модуля»; ADR-027).",
};
const storeDeps = (...folders: string[]): Pattern => ({
  group: folders.map((folder): string => `**/${folder}/**`),
  allowTypeImports: true,
  message:
    "Store і service імпортують свої залежності (api, mappers, services) лише як тип (`import type`): реалізації передає корінь композиції в app/ (CLAUDE.md, «Шари модуля»; ADR-027).",
});
// Виняток — базові класи shared/api/ (ADR-028): значенням їх імпортує лише api/ модуля.
const api = {
  group: [
    "**/stores/**",
    "**/viewmodels/**",
    "**/components/**",
    "**/entities/**",
    "**/schemas/**",
    "**/mappers/**",
    "**/services/**",
    "!**/shared/api/**",
  ],
  message:
    "api/ працює лише з Firebase SDK і типами DTO: не імпортує сутності, схеми, маппери, services і шари вище (CLAUDE.md, «Шари модуля»; ADR-027).",
};
// consts/ — не шар: їх імпортує будь-який шар модуля, а вони шарів не імпортують (ADR-025).
const constsLayers = {
  group: ["**/api/**", "**/stores/**", "**/services/**", "**/viewmodels/**", "**/components/**"],
  message:
    "consts/ не імпортують шари: це шари залежать від них (CLAUDE.md, «Структура»; ADR-025).",
};
// index.ts віддає іншим модулям лише екрани й типи; класи для зв'язування — у composition.ts.
const indexExports: Pattern = {
  group: ["./api/**", "./stores/**", "./mappers/**", "./services/**", "./viewmodels/**"],
  allowTypeImports: true,
  message:
    "index.ts експортує лише екрани й типи; класи api, stores, mappers, services і viewmodels — через composition.ts (CLAUDE.md, «Структура»; ADR-028).",
};

/**
 * Повний набір заборон для файлу глибини `depth`. `place` — де дозволено composition.ts фіч
 * (`composition`, лише корінь композиції) і сам корінь композиції (ще й `main`; тести — завжди).
 */
const restrictImports = (
  depth: Depth,
  patterns: Pattern[],
  place?: "composition" | "main",
): OxlintOverride["rules"] => ({
  "no-restricted-imports": [
    "error",
    {
      paths: [noManualMemo],
      patterns: [
        ...patterns,
        otherFeature(depth),
        toModuleFile(place === "composition"),
        toApp,
        ...(place === "composition" ? [] : [compositionEntry]),
        ...(place || depth === 2 ? [] : [appComposition]),
      ],
    },
  ],
});

/**
 * Override для папки `folder` (порожній — будь-яка): загальний, для `shared/` (ще й не імпортує
 * modules/) і для модулів (ще й межа модулів); окремо — для тестів у `__tests__/`, на рівень
 * глибше (ADR-027, REQ-TEST-05). Пізніші override перемагають ранні.
 */
const folderOverrides = (folder: string, patterns: (depth: Depth) => Pattern[]): OxlintOverride[] =>
  ([1, 2] as const).flatMap((depth): OxlintOverride[] => {
    const path = `${folder ? `${folder}/` : "*/"}${depth === 2 ? "__tests__/" : ""}**`;
    return [
      { files: [`**/${path}`], rules: restrictImports(depth, patterns(depth)) },
      {
        files: [`**/shared/${path}`],
        rules: restrictImports(depth, [...patterns(depth), toModules]),
      },
      {
        files: [`**/modules/*/${path}`],
        rules: restrictImports(depth, [...patterns(depth), otherModule(up(depth + 1))]),
      },
    ];
  });

export default defineConfig({
  plugins: ["typescript", "react", "jsx-a11y", "import", "unicorn", "vitest", "oxc"],
  // Власне правило layers/readonly-class-fields (lint/readonlyFieldsPlugin.ts, ADR-028).
  jsPlugins: ["./lint/readonlyFieldsPlugin.ts"],
  categories: { correctness: "error", suspicious: "warn" },
  options: { typeAware: true, denyWarnings: true },
  rules: {
    "typescript/no-floating-promises": "error",
    "typescript/no-misused-promises": "error",
    "typescript/no-explicit-any": "error", // REQ-TECH-11
    // Явний тип повернення в кожної функції, зокрема inline callbacks (CLAUDE.md, «Код»).
    "typescript/explicit-function-return-type": [
      "error",
      {
        allowExpressions: false,
        allowTypedFunctionExpressions: false,
        allowHigherOrderFunctions: false,
        allowIIFEs: false,
      },
    ],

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

    ...restrictImports(1, [firebase, effect]),
  },
  overrides: [
    // Будь-яка папка: app/, shared/ (не імпортує modules/) і модулі (межа модулів); тести,
    // зокрема в корені app/ і фіч (app/__tests__/routes.test.tsx), — на рівень глибше.
    ...folderOverrides("", (): Pattern[] => [firebase, effect]),
    // shared/firebase/ — єдине місце ініціалізації SDK.
    { files: ["**/shared/firebase/**"], rules: restrictImports(1, [effect, toModules]) },
    ...folderOverrides("components", (depth): Pattern[] => [
      firebase,
      effect,
      components,
      ...(depth === 1 ? [container] : []),
    ]),
    ...folderOverrides("viewmodels", (depth): Pattern[] => [
      firebase,
      effect,
      viewmodels,
      ...(depth === 1 ? [viewmodelStores] : []),
    ]),
    // Тест store передає справжній маппер, тож імпортує його як значення (ADR-027).
    ...folderOverrides("stores", (depth): Pattern[] => [
      firebase,
      effect,
      stores,
      depth === 1 ? storeDeps("api", "mappers", "services") : storeDeps("api"),
    ]),
    ...folderOverrides("services", (depth): Pattern[] => [
      firebase,
      effect,
      services,
      ...(depth === 1 ? [storeDeps("api", "mappers")] : []),
    ]),
    // Firebase SDK тут дозволено; тест api на емуляторі — теж (ADR-021).
    ...folderOverrides("api", (): Pattern[] => [effect, api]),
    ...folderOverrides("consts", (): Pattern[] => [firebase, effect, constsLayers]),
    // Effect Schema — у schemas/, mappers/ і shared/utils/; Timestamp — у схемах і тестах мапперів.
    ...folderOverrides("schemas", (): Pattern[] => [firebaseExceptFirestore]),
    ...folderOverrides("mappers", (depth): Pattern[] => [
      depth === 1 ? firebase : firebaseExceptFirestore,
    ]),
    ...folderOverrides("utils", (): Pattern[] => [firebase]),
    // Публічний інтерфейс: index.ts — для всіх, composition.ts — лише для кореня композиції.
    {
      files: ["**/modules/*/*.ts"],
      rules: restrictImports(1, [firebase, effect, otherModule("../")]),
    },
    {
      files: ["**/modules/*/index.ts"],
      rules: restrictImports(1, [firebase, effect, otherModule("../"), indexExports]),
    },
    { files: ["**/app/*/index.ts"], rules: restrictImports(1, [firebase, effect, indexExports]) },
    // Корінь композиції імпортує composition.ts фіч; його самого імпортують лише main.tsx і тести.
    {
      files: ["**/app/composition/**"],
      rules: restrictImports(1, [firebase, effect], "composition"),
    },
    {
      files: ["**/app/composition/__tests__/**"],
      rules: restrictImports(2, [firebase, effect], "composition"),
    },
    { files: ["**/src/main.tsx"], rules: restrictImports(1, [firebase, effect], "main") },
    // Класи шарів: поля readonly, крім службових #private (ADR-028).
    {
      files: [
        "**/src/**/api/**",
        "**/src/**/mappers/**",
        "**/src/**/services/**",
        "**/src/**/stores/**",
        "**/src/**/viewmodels/**",
        "**/src/shared/viewmodel/**",
      ],
      rules: { "layers/readonly-class-fields": "error" },
    },
    // Тести правил: Firebase SDK і @firebase/rules-unit-testing (ADR-017).
    {
      files: ["tests/rules/**"],
      rules: {
        ...restrictImports(1, [effect, api]),
        // Тести правил перевіряють результат через assertFails/assertSucceeds з
        // @firebase/rules-unit-testing: це теж перевірки, а не тест без assertions (ADR-017).
        "vitest/expect-expect": [
          "error",
          { assertFunctionNames: ["expect", "assertFails", "assertSucceeds"] },
        ],
      },
    },
  ],
});
