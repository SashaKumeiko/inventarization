# Виконані тікети

Архів тікетів зі статусом ✅. Тікет переноситься сюди з [TICKETS.md](TICKETS.md) без змін тексту, щойно отримує ✅; порядок і епіки ті самі. Відкриті тікети, легенда й таблиця епіків — у [TICKETS.md](TICKETS.md).

---

# Епік SETUP — ініціалізація проєкту

## SETUP-01 Каркас: Vite, React 19, TypeScript strict, React Compiler

**Статус:** ✅ готово

**Залежить від:** —

**Вимоги:** REQ-TECH-01, REQ-TECH-09, REQ-TECH-10

**Опис:** Порожній проєкт, на якому будується все інше: Vite, React 19, TypeScript у режимі strict і React Compiler (`babel-plugin-react-compiler`). Структура папок відповідає CLAUDE.md.

**Критерії готовності:**

- [x] `npm run dev` відкриває сторінку з українським заголовком
- [x] `tsconfig`: `strict: true`; збірка без помилок і попереджень TypeScript
- [x] React Compiler увімкнений у `vite.config.ts` (ADR-012); у React DevTools компонент стартової сторінки позначений як скомпільований — перевірено без браузера: `App` у dev і в production-збірці використовує кеш мемоізації з `react/compiler-runtime`
- [x] Створено папки `src/app`, `src/modules`, `src/shared/{firebase,models,ui,utils,i18n}`
- [x] `.gitignore` містить `node_modules`, `dist`, `.env.local`, `.env*.local` і логи емуляторів (`*-debug.log`)
- [x] Версія Node зафіксована (`.nvmrc`), Netlify використовуватиме ту саму
- [x] Тести: — (з'являються в SETUP-03)
- [x] `npm run build` проходить (`fmt` і `lint` з'являються в SETUP-02, `test` — у SETUP-03)
- [x] Оновлено статус тікета

## SETUP-02 Oxlint (type-aware) і Oxfmt

**Статус:** ✅ готово

**Залежить від:** SETUP-01

**Вимоги:** REQ-TECH-06, REQ-TECH-10

**Опис:** Лінтер і форматер з правилами з CLAUDE.md, щоб кожна наступна зміна перевірялася автоматично.

**Критерії готовності:**

- [x] `.oxlintrc.json`: плагіни `typescript`, `react`, `jsx-a11y`, `import`, `unicorn`, `vitest`; `correctness` — `error`, `suspicious` — `warn`; `options.typeAware: true` (додатково `oxc` і `options.denyWarnings`, ADR-013)
- [x] На рівні `error` увімкнені `typescript/no-floating-promises`, `typescript/no-misused-promises`, правила хуків React і правила React Compiler, наявні в Oxlint (`component-hook-factories`, `config`, `gating` в Oxlint немає, ADR-013)
- [x] Імпорт `useMemo`, `useCallback` і `memo` з `react` дає помилку лінтера з поясненням (`no-restricted-imports`)
- [x] Є `.oxfmtrc.json`; скрипти `lint`, `fmt`, `fmt:check` відповідають CLAUDE.md
- [x] `.gitattributes` з `* text=auto eol=lf`, щоб Git на Windows не перетворював переноси рядків на CRLF; наявні файли перенормалізовано (`git add --renormalize .`), попереджень LF/CRLF під час коміту немає
- [x] Перевірено вручну, без коміту: тимчасовий файл із промісом без `await` дає помилку `npm run lint` (`no-floating-promises`); так само імпорт `useMemo` дає помилку `no-restricted-imports`
- [x] Тести: — (з'являються в SETUP-03)
- [x] `npm run fmt`, `npm run lint`, `npm run build` проходять
- [x] Оновлено статус тікета

## SETUP-03 Vitest

**Статус:** ✅ готово

**Залежить від:** SETUP-02

**Вимоги:** REQ-TECH-07, REQ-TEST-01, REQ-PROC-01

**Опис:** Тестове середовище для чистих функцій, stores і хуків. Після тікета працюють усі чотири перевірки з CLAUDE.md.

**Критерії готовності:**

- [x] Vitest з `jsdom` і `@testing-library/react` (для `renderHook` і ключових тестів компонентів); налаштування в `vite.config.ts` разом із плагінами React Compiler, часовий пояс тестів `Europe/Kyiv` (ADR-014). `renderHook`, `render` і очищення між тестами перевірено тимчасовим тестом, без коміту
- [x] `npm run test` запускає тести один раз (без watch) і повертає ненульовий код, якщо тест упав (перевірено тимчасовим тестом, що падає)
- [x] Перша чиста функція: `shared/utils/dates.ts` → `toIsoDate(date)` повертає `YYYY-MM-DD` у локальному часовому поясі
- [x] Тести: `toIsoDate`, зокрема для часу біля півночі й на межі місяця та року
- [x] Плагін `vitest` в Oxlint перевіряє тестові файли без помилок (тимчасовий тест з `expect` без матчера дає помилку `vitest(valid-expect)`); тестові файли перевіряє й `tsc -b`, у бандл вони не потрапляють
- [x] `npm run fmt`, `lint`, `test`, `build` проходять
- [x] Оновлено статус тікета

## SETUP-04 Оболонка застосунку: маршрути, нижня навігація, теми, iOS

**Статус:** ✅ готово

**Залежить від:** SETUP-03

**Вимоги:** REQ-TECH-05, REQ-UX-01, REQ-UX-02, REQ-UX-10, REQ-IOS-01, REQ-IOS-02, REQ-IOS-04, REQ-USER-04, REQ-USER-05

**Опис:** Каркас інтерфейсу, до якого модулі підключаються реєстрацією в `app/`: React Router, макет із нижньою навігацією, базові стилі, теми й особливості iOS. Видимий результат — застосунок із вкладками-заглушками.

**Критерії готовності:**

- [x] React Router; маршрути `/` (головна) і `/settings` із заглушками; невідома адреса веде на `/`
- [x] Реєстр модулів в `app/`: модуль описує свої маршрути й пункт нижньої навігації (іконка і підпис); навігація будується з реєстру (`src/app/registry/`, ADR-015)
- [x] Нижня панель: пункти не менші за 44×44 px, з іконкою й підписом; активний пункт виділено не лише кольором; не більше 5 пунктів
- [x] `index.html`: `lang="uk"`, `viewport-fit=cover`; шапка й нижня панель мають відступи `env(safe-area-inset-*)`
- [x] CSS-змінні кольорів (фон, текст, статуси `ok`/`low`/`urgent`) для світлої й темної теми через `prefers-color-scheme`
- [x] Базовий стиль полів вводу: `font-size` не менше 16px
- [x] Стилі — CSS-модулі; іконки нижньої навігації — `lucide-react`; бібліотеки компонентів немає (ADR-011)
- [x] Усі тексти лежать у `shared/i18n/uk.ts`
- [x] Тести: побудова пунктів навігації з реєстру — чиста функція; також збирання маршрутів і ключовий сценарій оболонки (активний пункт, невідома адреса)
- [x] `npm run fmt`, `lint`, `test`, `build` проходять
- [x] Оновлено статус тікета

## SETUP-05 PWA: встановлення і робота офлайн

**Статус:** ✅ готово

**Залежить від:** SETUP-04

**Вимоги:** REQ-TECH-02, REQ-OFF-01, REQ-OFF-02, REQ-IOS-03, REQ-USER-02, REQ-USER-03, REQ-DOC-04, REQ-DOC-05

**Опис:** vite-plugin-pwa: маніфест, service worker, іконки. Застосунок встановлюється на екран і відкривається без мережі, а оновлення не перериває роботу посеред інвентаризації.

**Критерії готовності:**

- [x] Маніфест: назва й коротка назва українською, `display: standalone`, `start_url`, `theme_color` і `background_color`, іконки 192 і 512 px (зокрема maskable). Іконки генеруються з `assets/icon.svg` командою `npm run icons` (ADR-016)
- [x] `apple-touch-icon` 180×180 і мета-теги iOS для standalone
- [x] Service worker кешує оболонку. Після першого відкриття застосунок перезавантажується в режимі Offline у DevTools — власник перевірив у DevTools (2026-12-15); без браузера перевірено: precache `sw.js` містить `index.html`, JS, CSS, іконки й маніфест, `navigateFallback` на `index.html`, `vite preview` віддає всі файли; перевірку в DevTools робить власник (`docs/GUIDE.md`, «Перевірка на комп'ютері»)
- [x] Оновлення: підказка «Доступна нова версія» з кнопкою «Оновити» (`registerType: 'prompt'`), без примусового перезавантаження; також «Пізніше», щоб відкласти оновлення (`src/app/pwa/`)
- [x] DevTools не показує помилок маніфесту, застосунок доступний для встановлення — власник перевірив у DevTools (2026-12-15); без браузера перевірено: зібраний `manifest.webmanifest` має всі обов'язкові для встановлення поля, PNG мають заявлені розміри, зібраний `index.html` містить `<link rel="manifest">` (його вставляє плагін); перевірку в DevTools робить власник
- [x] Створено `docs/GUIDE.md` з розділом «Встановлення на телефон»: Android (Chrome → меню → «Встановити застосунок») і iPhone (Safari → «Поділитися» → «На початковий екран»)
- [x] Тести: логіка підказки оновлення (viewmodel) з підміненою реєстрацією SW; також чиста функція видимості й ключовий сценарій компонента
- [x] `npm run fmt`, `lint`, `test`, `build` проходять
- [x] Оновлено `docs/GUIDE.md` і статус тікета

## SETUP-06 Firebase і емулятори

**Статус:** ✅ готово

**Залежить від:** SETUP-03

**Вимоги:** REQ-TECH-03, REQ-TECH-07, REQ-OFF-03, REQ-SEC-02, REQ-TEST-03, REQ-DOC-02

**Опис:** Ініціалізація Firebase у `shared/firebase`, локальні емулятори Firestore і Auth та інфраструктура тестів правил. Після тікета функції можна розробляти локально без реального Firebase-проєкту.

**Критерії готовності:**

- [x] `shared/firebase/`: `initializeApp` з `VITE_FIREBASE_*`; `initializeFirestore` з `persistentLocalCache` і `persistentMultipleTabManager`; `getAuth` — `getFirebase()` у `src/shared/firebase/firebase.ts`, перший виклик у `main.tsx` (ADR-017)
- [x] Змінні середовища перевіряються під час старту: якщо змінної бракує, видно зрозумілу помилку, а не `undefined` у конфігу — `readFirebaseEnv` з тестами; перевірено в headless Chrome: без `.env.local` сторінка показує повідомлення з назвами відсутніх змінних
- [x] Є `.env.example` з усіма `VITE_FIREBASE_*` без значень (4 змінні, які потрібні Firestore і Auth, ADR-017)
- [x] Лише в режимі `emulators` (змінено після рев'ю за згодою власника) застосунок підключається до емуляторів Auth і Firestore — `npm run dev:emulators` (`.env.emulators`); production-збірка гілки з емуляторами не містить; перевірено в headless Chrome під `emulators:exec`: через `getFirebase()` анонімний вхід в емуляторі Auth повернув uid, а читання з емулятора Firestore — `permission-denied` від правил
- [x] `firebase.json` (емулятори Firestore, Auth, UI); `.firebaserc` з demo-проєктом (`demo-inventarization`); `firestore.rules` за замовчуванням забороняє все
- [x] Тести правил: `@firebase/rules-unit-testing`, окремий скрипт `npm run test:rules` через `firebase emulators:exec`. Перший тест: неавтентифікований користувач нічого не читає (також: не отримує список, не пише; автентифікований теж не має доступу). Тимчасово дозвільне правило читання дає падіння тестів і ненульовий код
- [x] Рішення, як тести правил поєднуються з `npm run test` (емулятору потрібна Java), записано новим ADR у `docs/DECISIONS.md` (ADR-017); команди оновлено в CLAUDE.md
- [x] `docs/GUIDE.md`: розділ «Локальний запуск з емуляторами» (Node, Java, firebase-tools, `.env.local`, команди)
- [x] `npm run fmt`, `lint`, `test`, `test:rules`, `build` проходять
- [x] Оновлено `docs/GUIDE.md`, `docs/DECISIONS.md` і статус тікета

## SETUP-07 Деплой на Netlify і реальний Firebase-проєкт

**Статус:** ✅ готово

**Залежить від:** SETUP-05, SETUP-06

**Вимоги:** REQ-TECH-08, REQ-USER-02, REQ-DOC-01, REQ-DOC-03

**Опис:** Публікація з приватного GitHub-репозиторію на Netlify і створення реального Firebase-проєкту. Кроки у вебінтерфейсах (GitHub, Netlify, Firebase Console) виконує власник за інструкцією, агент готує конфіг та інструкцію. Після тікета застосунок можна встановити на обидва телефони.

**Критерії готовності:**

- [x] `netlify.toml`: команда збірки, папка `dist`, версія Node, SPA-redirect `/* → /index.html 200`, заголовок `Cache-Control: no-cache` для `sw.js` і `index.html`
- [x] Автодеплой лише з гілки `main`; deploy previews і branch deploys вимкнені (ADR-007)
- [x] Firebase-проєкт створено, Firestore увімкнено, змінні `VITE_FIREBASE_*` додано в Netlify — проєкт `inventarization-d70af`, веб-застосунок «Домашні запаси», Firestore в `eur3`; змінні — у проєкті Netlify `inventarization-tlkv`
- [x] Правила публікуються командою з інструкції з явним реальним проєктом, бо типовий проєкт у `.firebaserc` — demo: `npm run deploy:rules` (`firebase deploy --only firestore:rules --project prod`, аліас `prod` → `inventarization-d70af`). Правила з репозиторію (deny all) опубліковано
- [x] Збірка на Netlify падає, якщо бракує `VITE_FIREBASE_*`: перевірка у `vite.config.ts` лише на CI (`process.env.NETLIFY === "true"`) через `readFirebaseEnv`. Інакше задеплоїться непрацездатний застосунок, у якому не зареєструється й підказка оновлення (ADR-020)
- [x] Домен Netlify додано в Authorized domains Firebase Auth (`inventarization-tlkv.netlify.app`)
- [x] Застосунок відкривається за HTTPS і встановлюється на Android (Chrome) та iPhone (Safari) — перевірено власником
- [x] `docs/GUIDE.md`: розділи «Створення проєкту Firebase» і «Деплой на Netlify» (включно з Authorized domains)
- [x] Тести: — (конфігурація)
- [x] `npm run fmt`, `lint`, `test`, `build` проходять
- [x] Оновлено `docs/GUIDE.md` і статус тікета

## SETUP-08 Український екран помилки

**Статус:** ✅ готово

**Залежить від:** SETUP-04

**Вимоги:** REQ-USER-04

**Опис:** З'явилося під час рев'ю SETUP-04. Якщо під час рендеру трапляється помилка, React Router показує власну англомовну сторінку. Замість неї має бути зрозумілий український екран з дією, яка повертає користувача до роботи.

**Критерії готовності:**

- [x] `errorElement` (або `ErrorBoundary`) на кореневому маршруті показує екран помилки в стилі застосунку
- [x] На екрані є текст українською і дії: «Спробувати ще раз» (перезавантажити сторінку) і «На головну»
- [x] Технічні деталі помилки користувачу не показуються; у dev-режимі їх видно в консолі — у консоль їх пише сам React Router (і в dev, і в prod), власного логування немає
- [x] Тексти — у `shared/i18n/uk.ts`, стилі — CSS-модулі, екран працює у світлій і темній темі — екран без макета сам відступає від `env(safe-area-inset-*)`
- [x] Тести: помилка рендеру дочірнього маршруту показує український екран (тест компонента) — відхилення: замість окремого тесту компонента тест оболонки `routes.test.tsx` над справжнім `appRoutes`
- [x] `npm run fmt`, `lint`, `test`, `build` проходять
- [x] Оновлено статус тікета

## SETUP-09 Життєвий цикл модулів у реєстрі

**Статус:** ✅ готово

**Залежить від:** SETUP-05

**Вимоги:** REQ-TECH-05, REQ-PROC-02

**Опис:** З'явилося під час архітектурного рев'ю SETUP-01…05. Реєстр модулів (ADR-015) зараз описує лише маршрути й пункт навігації. AUTH, HOUSE і CHEM потрібні публічні маршрути, онбординг, старт підписок і скидання при виході. Без спільного механізму кожен тікет вигадає своє рішення, а модулі почнуть імпортувати один одного. Тікет розширює реєстр, функцій входу і даних ще не робить.

**Критерії готовності:**

- [x] Стартовою сторінкою керує `app/` (константа на кшталт `START_PATH` і перенаправлення з `/`). Модулі не реєструють `index` і `/`, `collectRoutes` це перевіряє (за рішенням власника замість перевірки під час роботи — тест `appModules.test.ts` над справжнім реєстром, ADR-018); псевдомодуль «Головна» прибрано або перетворено на звичайний модуль зі своєю адресою
- [x] Маршрут модуля має рівень доступу: публічний, «увійшов» або «учасник домогосподарства». Поки немає автентифікації, захист — заглушка, яку AUTH-01 замінить справжньою перевіркою (за рішенням власника рівень — стан користувача: маршрут бачить лише користувач саме в цьому стані, ADR-018)
- [x] Модуль може оголосити `start(ctx)` (запуск підписок, коли відомий `householdId`) і `reset()` (очищення при виході). Порядок викликів веде `app/`, а модулі не імпортують `app/` і один одного
- [x] Екран `/settings` належить `app/` і складається із секцій, які модулі оголошують у реєстрі
- [x] Кореневий макет над усіма маршрутами (зокрема майбутніми публічними) показує підказку оновлення; відступ підказки залежить від того, чи є нижня панель
- [x] ADR з описом реєстру (новий або уточнення ADR-015); розділ «Структура» в CLAUDE.md відповідає коду
- [x] Тести: чисті функції реєстру (доступ, заборона `/`, порядок `start`/`reset`); тест оболонки: підказка видна на маршруті без нижньої панелі (доступ після спрощення до порівняння перевіряє тест оболонки `routes.test.tsx`)
- [x] `npm run fmt`, `lint`, `test`, `build` проходять
- [x] Оновлено статус тікета

## SETUP-10 Межі шарів перевіряє лінтер

**Статус:** ✅ готово

**Залежить від:** SETUP-09

**Вимоги:** REQ-TECH-06, REQ-PROC-01

**Опис:** З'явилося під час архітектурного рев'ю SETUP-01…05. Правило шарів `components → viewmodels → stores → api` і межі модулів з CLAUDE.md зараз тримаються лише на уважності агентів. Oxlint має ловити порушення автоматично.

**Критерії готовності:**

- [x] `oxlint.config.ts` (`overrides` + `no-restricted-imports` з `patterns`): `components` не імпортують `stores` і `api`; `viewmodels` не імпортують `api`; `stores` не імпортують `viewmodels` і `components`
- [x] `firebase/*` і `virtual:pwa-register` імпортуються лише з `**/api/**` і `shared/firebase/**`; виняток для `firebase/*` — `tests/rules/**`
- [x] Модуль імпортує інший модуль лише через його `index.ts`; `shared/` не імпортує `modules/` і `app/`
- [x] Повідомлення правил українською з посиланням на CLAUDE.md
- [x] Перевірено вручну на тимчасових файлах, що кожне правило спрацьовує (файли видалено)
- [x] `npm run fmt`, `lint`, `test`, `build` проходять
- [x] Оновлено статус тікета

## SETUP-11 Хостинг на Firebase Hosting замість Netlify

**Статус:** ✅ готово

**Залежить від:** SETUP-07

**Вимоги:** REQ-TECH-08, REQ-DOC-03

**Опис:** Netlify замінено на Firebase Hosting реального проєкту: без плашки й ліміту деплоїв, проксі `/__/auth/*` не потрібен (ADR-024). Деплой — `npm run deploy` з комп'ютера власника.

**Критерії готовності:**

- [x] `firebase.json`, секція `hosting`: `dist`, SPA-rewrite, `Cache-Control: no-cache`, `immutable` для `/assets/**` (ADR-024)
- [x] `netlify.toml` і все про Netlify прибрано з коду й `package.json`; `.firebase/` (кеш деплою) у `.gitignore`
- [x] `npm run deploy`: збірка в режимі Vite `deploy` і `firebase deploy --only hosting,firestore:rules --project prod`. Збірка для деплою падає, якщо бракує `VITE_FIREBASE_*`; `npm run build` без `.env.local` проходить
- [x] Збірка для деплою падає, якщо `VITE_FIREBASE_PROJECT_ID` не збігається з `prod` у `.firebaserc` або `VITE_FIREBASE_AUTH_DOMAIN` не `<projectId>.firebaseapp.com`
- [x] Service worker і далі не підміняє `/__/*` на `index.html` (`navigateFallbackDenylist`)
- [x] ADR-024; статуси ADR-007, ADR-020, ADR-022 оновлено
- [x] `docs/GUIDE.md` (деплой, вхід через Google), `docs/modules/auth.md`, `CLAUDE.md` (стек, команди, структура)
- [x] Перший `npm run deploy` виконано; `https://inventarization-d70af.firebaseapp.com` відкриває застосунок, `/__/auth/handler` — службову сторінку Firebase, а не застосунок
- [x] Застосунок перевстановлено на обох телефонах з нової адреси; перевірка входу — блокувальний критерій AUTH-02 (власник, 2026-12-17)
- [x] Тести: — (конфігурація)
- [x] `npm run fmt`, `lint`, `test`, `build`, `test:rules` проходять
- [x] Оновлено статус тікета

## SETUP-12 Effect Schema, DTO і маппери

**Статус:** ✅ готово

**Залежить від:** CHEM-01

**Вимоги:** REQ-TECH-12, REQ-TECH-13

**Опис:** Документи Firestore перевіряються схемами Effect Schema замість ручного читання полів у конвертерах. Типи в `shared/` розкладено за призначенням: сутності (`entities/`), типи запитів і допоміжні (`types/`), константи (`consts/`), схеми документів (`dto/`) і перетворення DTO ↔ сутність (`mappers/`). Поведінка перевірки не змінюється (ADR-025, ADR-026).

**Критерії готовності:**

- [x] Залежність `effect` (3.x, `effect/Schema`); розмір JS у `dist` (gzip) до і після записано в ADR-026
- [x] `shared/entities/`: `Item`, `Household`, `UserProfile`, `AuthUser`; `shared/types/`: `NewItem`, `Status`, `ModuleId`, `SignInError`; `shared/consts/` без змін. `entities/` і `types/` не містять значень, `consts/` — типів
- [x] `shared/dto/`: схеми документів `items`, `households`, `users` і похідні від них типи DTO; невідомі поля ігноруються
- [x] `shared/mappers/`: DTO ↔ сутність. Пошкоджена позиція — `null`, пошкоджене домогосподарство чи профіль — помилка з адресою документа й назвою поля (ADR-025); запис ставить службові поля так само, як конвертери
- [x] `shared/firebase/` — лише ініціалізація (і опції читання знімків); `converters.ts` видалено
- [x] `oxlint.config.ts`: межі `entities/`, `types/`, `consts/`, `dto/`, `mappers/`; `effect` — лише в `dto/` і `mappers/`; шари вище `api/` не імпортують `dto/` і `mappers/`. Перевірено на тимчасових файлах (файли видалено)
- [x] ADR-026; статус ADR-025 оновлено. `CLAUDE.md` (стек, структура, шари, дані, код), `docs/modules/*.md`, коментарі зі шляхами
- [x] Тести: маппери (повні дані, відсутні й пошкоджені поля, невідомі поля, запис) — перенесено з тестів конвертерів; для кожної схеми перевірено гілку помилки декодування
- [x] `npm run fmt`, `lint`, `test`, `build`, `test:rules` проходять
- [x] Оновлено статус тікета

## SETUP-13 Шар mappers, DI у stores, Effect 4

**Статус:** ✅ готово

**Залежить від:** SETUP-12

**Вимоги:** REQ-TECH-09, REQ-TECH-12, REQ-TECH-13, REQ-TEST-05

**Опис:** Api лише викликає Firebase SDK і працює з DTO, перетворення DTO ↔ сутність робить маппер-клас модуля, а store отримує api й маппер через фабрику від кореня композиції в `app/` замість лінивого `getXxxApi()` і `vi.mock`. Схеми Effect Schema — у `schemas/`, типи DTO — у `dto/`. `effect` оновлено до 4.x. Тести перенесено в папки `__tests__` (ADR-027).

**Критерії готовності:**

- [x] `effect` 4.x; схеми переписано на API 4.x; розмір схем і мапперів з `effect` (мініфіковано, без Firebase, gzip) на 3.x і 4.x записано в ADR-027
- [x] `shared/schemas/`: `TimestampToDate`, `ItemSchema`, `HouseholdSchema`, `UserProfileSchema` з простими перетвореннями; `shared/dto/` — лише типи, похідні від схем; `shared/mappers/` прибрано, `decodeOrThrow` — у `shared/utils/`
- [x] `chemicals/mappers/ChemicalMapper` (`toEntity`: пошкоджена позиція — `null`, невідома категорія — `"other"`; `toDto` без службового часу), сутність `ChemicalItem` і тип `NewChemicalItem`
- [x] `auth`: api лише над SDK (Firebase `User` як `AuthUserDto`, помилки як є), `AuthMapper` (`AuthUser`, коди помилок входу), `createAuthStore({ api, mapper })`, контекст і `useAuthStore`
- [x] `app/pwa`: `createUpdateStore({ api })`, контекст і `useUpdateStore`
- [x] Корінь композиції `app/composition/`: `createAppStores`, `getAppStores`, `AppStoresProvider`; `main.tsx` бере stores звідти; життєвий цикл ADR-018 працює
- [x] `oxlint.config.ts`: межі шарів `components → viewmodels → stores → (api, mappers, services)`, store імпортує api/mappers/services лише як тип, `effect` — лише в `schemas/`, `mappers/`, `shared/utils/`, api без сутностей/схем/мапперів, `entities/`/`types/`/`dto/` — лише `import type`; ті самі межі для `__tests__/`. Перевірено на тимчасових файлах (25 порушень зловлено, 5 дозволених імпортів пройшли; файли видалено)
- [x] Тести в `__tests__/` (REQ-TEST-05): до перенесення й після — 21 файл (20 + 1 на емуляторі), 104 тести `npm run test`
- [x] Тести: store — фабрика з підміненим api і справжнім маппером, без `vi.mock`; маппери; схеми й `decodeOrThrow` (гілки помилок); api на емуляторі перевіряє сирі дані
- [x] ADR-027; статуси ADR-019, ADR-021, ADR-023, ADR-025, ADR-026. `CLAUDE.md` (стек, структура, шари, дані, код, тести), `docs/modules/*.md`
- [x] `npm run fmt`, `lint`, `test`, `build`, `test:rules` проходять
- [x] Оновлено статус тікета

## SETUP-14 Менше контексту для агентів

**Статус:** ✅ готово

**Залежить від:** SETUP-13

**Вимоги:** REQ-PROC-03

**Опис:** Документи в `docs/` займають ~280 КБ, і агенти читають `TICKETS.md` і `DECISIONS.md` повністю, хоча для тікета потрібні кілька відсотків. Агент тікета і рев'юери читають лише те, що стосується їхньої зони.

**Критерії готовності:**

- [x] `CLAUDE.md`, «Документація і процес»: правило — агент тікета і рев'юери читають лише свій тікет (пошуком за ID), вимоги з його переліку (пошуком за ID), ADR, на які посилаються тікет і потрібні розділи `CLAUDE.md`, `docs/modules/<модуль>.md` модулів, які змінюють, і код своєї зони; решту — лише якщо без цього не обійтися
- [x] `docs/DECISIONS.md`: на початку зміст — по одному рядку на ADR (номер, назва, статус)
- [x] Тікети ✅ перенесено в `docs/TICKETS-DONE.md` без змін тексту; у `TICKETS.md` лишаються ⬜, 🔄, ⏸, таблиця епіків і посилання на архів; правило в `CLAUDE.md`: тікет після ✅ переїжджає в архів
- [x] Посилання на `TICKETS.md` в інших документах і `CLAUDE.md` враховують архів
- [x] `npm run fmt` проходить (форматування markdown)
- [x] Оновлено статус тікета

## SETUP-15 Api, stores і viewmodels — класи

**Статус:** ✅ готово

**Залежить від:** SETUP-14

**Вимоги:** REQ-TECH-09

**Опис:** Api, stores і viewmodels стають класами з методами; залежності — через конструктор, екземпляри створює корінь композиції в `app/`. Стан stores лишається в Zustand незмінними знімками: клас містить лише `readonly`-поля і методи-дії, інакше React Compiler не побачить змін (ADR-004).

**Критерії готовності:**

- [x] Api — класи (`new AuthApi(auth)`, `new ChemicalsApi(db)` (приклад, з'явиться в CHEM-02)), лише Firebase SDK і DTO; тести на емуляторі (ADR-021) створюють клас над емулятором
- [x] Stores — класи: `readonly state` (Zustand vanilla `createStore`), методи-дії стрілками; залежності (api, mapper, services) — у конструкторі; без мутацій полів
- [x] Viewmodels — класи: обчислення для екрана — методи (замість чистих функцій у `*Logic.ts`), обробники — методи-стрілки; `subscribe` і `getSnapshot` (знімок `view` кешується, поки стан store не змінився — спільний базовий клас, інакше `useSyncExternalStore` зациклить рендери)
- [x] Хуків на кожен екран немає: один спільний `useViewModel(XxxViewModel)` у `shared/` тримає екземпляр (`useState`), підписується через `useSyncExternalStore` і повертає `[view, vm]`; компонент читає `view` і викликає методи `vm`
- [x] Навігація — через `router.navigate()` роутера `createBrowserRouter`, який viewmodel отримує в конструкторі (без `useNavigate` у viewmodel)
- [x] Корінь композиції `app/composition` створює екземпляри api → mapper → store і реєструє залежності кожного класу viewmodel у контейнері; `useViewModel` бере їх з одного контексту-контейнера замість окремих `AuthStoreContext`/`UpdateStoreContext`
- [x] Тести: viewmodel — `new XxxViewModel(fakeStore, fakeRouter)`, перевірка `getSnapshot()` і методів без React; компоненти — з підміненим контейнером
- [x] Модулі `auth` і `app/pwa` переведено; тести: store і viewmodel — `new` з фейковими залежностями, без `vi.mock`
- [x] ADR-028; `CLAUDE.md`: «Шари модуля» (класи, правило `readonly` і стану в Zustand), «Тести»; ADR-021/027 — «частково змінено ADR-028»
- [x] Лінтер: межі шарів як у SETUP-13; за можливості — правило проти мутацій полів класу (або пояснення, чому немає)
- [x] `npm run fmt`, `lint`, `test`, `build`, `test:rules` проходять
- [x] Оновлено `docs/modules/*.md` і статус тікета

---

# Епік AUTH — автентифікація

## AUTH-01 Стан сесії і захист маршрутів

**Статус:** ✅ готово

**Залежить від:** SETUP-04, SETUP-06, SETUP-09, SETUP-10

**Вимоги:** REQ-TECH-04, REQ-TEST-02

**Опис:** Модуль `auth`: підписка на стан входу, store сесії і захист маршрутів. Користувач без входу бачить лише екран входу, сесія зберігається між запусками.

**Критерії готовності:**

- [x] `modules/auth/api`: `authApi.subscribe(onChange)` повертає функцію відписки й доменний тип `AuthUser` (`uid`, `email`, `displayName`), а не об'єкт Firebase (ADR-021)
- [x] `authStore` (Zustand): `status: 'loading' | 'signedIn' | 'signedOut'` і `user`
- [x] Захист маршрутів в `app/`: поки `loading`, видно splash; при `signedOut` — перехід на `/login`; після входу — повернення на сторінку, з якої перенаправили (`docs/modules/auth.md`)
- [x] Є екран `/login` (кнопка входу додається в AUTH-02)
- ~~Перевірено вручну з емулятором: сесія зберігається після перезапуску~~ — перенесено в AUTH-02 (погоджено власником)
- [x] Тести: store з підміненим api (`loading → signedIn → signedOut`); рішення guard як чиста функція (стан → маршрут)
- [x] Як api-модулі тестуються на емуляторі, записано в ADR разом з першим api-модулем (наприклад, фабрика, що приймає `db`/`auth`, на кшталт `createAuthApi(auth)`, і лінивий публічний екземпляр): `getFirebase()` читає конфіг із середовища, тож тест не може підставити емуляторний Firestore — ADR-021
- [x] Створено `docs/modules/auth.md` за шаблоном `docs/modules/chemicals.md`
- [x] `npm run fmt`, `lint`, `test`, `build` проходять
- [x] Оновлено `docs/modules/auth.md` і статус тікета

## AUTH-02 Вхід через Google

**Статус:** ✅ готово

**Залежить від:** AUTH-01, SETUP-07, SETUP-11

**Вимоги:** REQ-AUTH-01, REQ-USER-02, REQ-USER-03, REQ-DOC-01

**Опис:** Кнопка «Увійти через Google» на екрані входу. У першій версії це єдиний спосіб входу (ADR-010), тому головний критерій — вхід працює на iPhone у встановленому застосунку. Якщо там не працює, тікет зупиняється, і з власником вирішуємо, чи відновлювати email link (AUTH-03, AUTH-04).

**Критерії готовності:**

- [x] `AuthApi.signInWithGoogle()`. Спосіб обрано з урахуванням standalone-режиму iOS і блокування стороннього сховища в Safari. Рекомендований варіант — `signInWithRedirect` через власний домен: Netlify проксіює `/__/auth/*` на `<project>.firebaseapp.com`, правило проксі стоїть перед SPA-redirect, а `authDomain` дорівнює домену застосунку. Рішення й причину записано в `docs/modules/auth.md`
- [x] Помилки (немає мережі, вхід скасовано тощо) показані українською. Скасування входу користувачем не вважається помилкою
- [x] Поки триває вхід, кнопка неактивна й показує стан завантаження
- [x] Вхід працює з емулятором Auth
- [x] **Блокувальний:** вхід від початку до кінця перевірено на iPhone у застосунку з початкового екрана і на Android у встановленому застосунку; після перезапуску застосунку сесія зберігається (на пристроях і з емулятором; перевірку з емулятором перенесено з AUTH-01) — власник перевірив на Android і iPhone 2026-12-17: вхід, сесія після перезапуску, скасування, вихід
- [x] Не знадобилося: на iPhone вхід працює. Якщо на iPhone вхід не працює, спроби й результат записано в `docs/modules/auth.md`, тікету поставлено ⏸, а власнику поставлено питання про AUTH-03 і AUTH-04
- [x] Тести: viewmodel — коди помилок перетворюються на тексти, стан завантаження, обробка результату redirect (api підмінений)
- [x] `docs/GUIDE.md`: як увімкнути провайдер Google у Firebase, налаштувати проксі й `authDomain` і додати redirect URI `https://<домен>/__/auth/handler` до OAuth-клієнта в Google Cloud Console
- [x] `npm run fmt`, `lint`, `test`, `build` проходять
- [x] Оновлено `docs/modules/auth.md` і статус тікета

## AUTH-05 Вихід і скидання стану

**Статус:** ✅ готово

**Залежить від:** AUTH-01

**Вимоги:** REQ-AUTH-04, REQ-HOUSE-05

**Опис:** Вихід з акаунта з екрана налаштувань. Вихід скидає стан усіх модулів і закриває всі підписки Firestore, щоб дані попереднього користувача не лишалися в пам'яті й не виникали помилки доступу.

**Критерії готовності:**

- [x] Реєстр скидання в `app/`: кожен модуль реєструє функцію `reset` свого store (відписка й очищення), вихід викликає всі зареєстровані функції (`AppModule.reset` і `resetModules` з SETUP-09; вихід — `useSettingsViewModel` в `app/settings`)
- [x] Порядок дій: спочатку відписка й очищення stores, потім `signOut` (без помилок `permission-denied` у підписках)
- [x] Екран `/settings` з кнопкою «Вийти» з підтвердженням; пункт «Налаштування» в нижній навігації (підтвердження на місці; пункт «Налаштування» вже був з SETUP-09)
- [x] Після виходу видно екран входу, кнопка «Назад» не повертає до даних (перевірено в `app/routes.test.tsx`; на пристрої — після AUTH-02)
- [x] У `docs/modules/auth.md` записано рішення й причину: чи очищати при виході локальний кеш Firestore
- [x] Тести: вихід викликає `reset` усіх зареєстрованих stores, а потім `signOut` (api підмінений; порядок перевіряє `app/routes.test.tsx`)
- [x] `npm run fmt`, `lint`, `test`, `build` проходять; `test:rules` теж
- [x] Оновлено `docs/modules/auth.md` і статус тікета

---

# Епік HOUSEHOLD — домогосподарство

## HOUSE-01 Модель і правила: users і households

**Статус:** ✅ готово

**Залежить від:** AUTH-01

**Вимоги:** REQ-DATA-01, REQ-DATA-04, REQ-DATA-05, REQ-SEC-01, REQ-TEST-04

**Опис:** Типи, конвертери і правила безпеки для профілю користувача й домогосподарства, поки без інтерфейсу. На цьому тримається доступ до всіх даних: учасник — той, чий uid є в `memberIds`.

**Критерії готовності:**

- [x] `shared/models`: `Household` (`id`, `name`, `ownerId`, `memberIds`, `inviteCode`, `createdAt`, `updatedAt`, `updatedBy`) і `UserProfile` (`uid`, `displayName`, `householdId`)
- [x] Конвертери Firestore у `shared/firebase`: поля з Firestore перевіряються як `unknown`; моменти часу — `Timestamp`
- [x] `users/{uid}`: читати й писати може лише сам користувач; `householdId` можна встановити лише на домогосподарство, де він є в `memberIds`
- [x] `households/{id}`: створити можна лише з `ownerId == auth.uid` і `memberIds == [auth.uid]`; читати й оновлювати можуть лише учасники; `ownerId`, `memberIds` (крім приєднання, HOUSE-03) і `createdAt` змінити не можна; `updatedBy == auth.uid`; видалення заборонене
- [x] Допоміжні функції правил (`isSignedIn()`, `isMember(householdId)`) винесено для використання в підколекціях
- [x] Тести правил: учасник читає своє домогосподарство; чужий автентифікований користувач не читає й не пише ні чуже домогосподарство, ні `users/{інший uid}`; неавтентифікований не має доступу ні до чого; не можна створити домогосподарство з чужим uid у `memberIds`
- [x] Тести: конвертери (повні дані, відсутні поля, пошкоджені поля)
- [x] Створено `docs/modules/household.md` за шаблоном `docs/modules/chemicals.md`
- [x] `npm run fmt`, `lint`, `test`, `test:rules`, `build` проходять
- [x] Оновлено `docs/modules/household.md` і статус тікета

---

# Епік CHEM — побутова хімія

## CHEM-01 Модель позиції і правила items

**Статус:** ✅ готово

**Залежить від:** HOUSE-01

**Вимоги:** REQ-CHEM-01, REQ-DATA-02, REQ-DATA-05, REQ-DATA-06, REQ-DATA-07, REQ-SEC-01, REQ-TEST-04

**Опис:** Спільний тип позиції для всіх модулів, конвертер і правила для `households/{id}/items`, поки без інтерфейсу. Невеликий підготовчий тікет перед першим робочим результатом (CHEM-02).

**Критерії готовності:**

- [x] `shared/types` і `shared/consts`: `Status = 'ok' | 'low' | 'urgent'` разом із масивом значень, `ModuleId` і `Item` з полями MVP: `name`, `module`, `category`, `status`, `updatedAt`, `updatedBy`. Необов'язкові поля REQ-DATA-06 додаються після MVP (CHEM-09, CHEM-12)
- [x] Категорії хімії (пральня, кухня, ванна, прибирання, інше) — константа в модулі `chemicals`, підписи лежать у `uk.ts`
- [x] Конвертер `Item` у `shared/firebase`: пошкоджені чи невідомі поля з Firestore не ламають застосунок
- [x] `firestore.rules` для `items`: читати й писати можуть лише учасники; під час запису `status` — одне з трьох значень, `module` — з дозволених, `name` — непорожній рядок обмеженої довжини, `updatedBy == auth.uid`, `updatedAt == request.time`; інших полів документ не має (`keys().hasOnly`)
- [x] Тести правил: учасник створює й читає позицію; чужий користувач не читає й не пише; запис з неправильним статусом, чужим `updatedBy` чи зайвим полем відхиляється
- [x] Тести: конвертер (у Firestore і з Firestore, з пошкодженими полями)
- [x] `npm run fmt`, `lint`, `test`, `test:rules`, `build` проходять
- [x] Оновлено `docs/modules/chemicals.md` (розділ «Модель даних») і статус тікета
