# Домашні запаси — PWA

Спільний застосунок для обліку домашніх запасів двох людей (подружжя): побутова хімія, аптечка, регулярне обслуговування, список покупок.
Інтерфейс українською, mobile-first. Пристрої: Android (Chrome) і iPhone (Safari, встановлено на початковий екран).

## Стек

- React 19 + React Compiler + TypeScript (strict) + Vite
- vite-plugin-pwa (маніфест, service worker, офлайн)
- Firebase: Firestore (дані, офлайн-кеш, синхронізація в реальному часі) + Authentication
- Zustand — сховища стану (stores)
- Effect 4.x, лише Effect Schema (`effect/Schema`) — перевірка документів Firestore у `schemas/`; `effect/Effect` — лише `Effect.succeed(…)` як значення за замовчуванням у схемі (ADR-026, ADR-027)
- UI: власні компоненти в `shared/ui`, CSS-модулі + CSS-змінні, іконки `lucide-react`. Без бібліотек компонентів і Tailwind (ADR-011)
- Oxlint — лінтер (з type-aware правилами), Oxfmt — форматування. ESLint і Prettier не використовуються
- Хостинг — Firebase Hosting (статичні файли, `https://inventarization-d70af.firebaseapp.com`, ADR-024)

## Команди

- `npm run dev` — локальний запуск з реальним Firebase-проєктом (потрібен `.env.local`, шаблон — `.env.example`)
- `npm run dev:emulators` — локальний запуск з емуляторами: режим Vite `emulators` з `.env.emulators`; лише в цьому режимі застосунок підключається до емуляторів (ADR-017)
- `npm run emulators` — запустити емулятори Auth і Firestore з UI (http://127.0.0.1:4000); дані зберігаються в `.emulator-data` після Ctrl+C і відновлюються під час старту (ADR-017); потрібна Java 21+; `firebase-tools` — dev-залежність, глобальний CLI не потрібен
- `npm run build` — збірка (має проходити без помилок і попереджень TypeScript)
- `npm run lint` — `oxlint --type-aware` без `lint/__fixtures__/` (навмисні порушення для тесту меж, ADR-028)
- `npm run fmt` — `oxfmt` (форматує всі файли)
- `npm run fmt:check` — `oxfmt --check` (лише перевірка)
- `npm run icons` — перегенерувати PNG-іконки PWA з `assets/icon.svg` (ADR-016)
- `npm run test` — Vitest (без Java й емуляторів)
- `npm run test:rules` — тести на емуляторах Firestore і Auth через `firebase emulators:exec`: `firestore.rules` (`tests/rules/`) і api-модулів (`*.emulator.test.ts`); емулятори запускаються і зупиняються самі, завжди з порожніми даними, на власних портах і з власним demo-проєктом (`firebase.test.json`), тож можна поруч з `npm run emulators`; потрібна Java 21+ (ADR-017, ADR-021)
- `npm run deploy` — зібрати застосунок (режим Vite `deploy`, змінні з `.env.local`; без них збірка падає) і опублікувати його та `firestore.rules` у реальний проєкт через аліас `prod`; потрібен `npx firebase login` (ADR-024)
- `npm run deploy:rules` — опублікувати `firestore.rules` у реальний проєкт через аліас `prod`; потрібен `npx firebase login` (ADR-020)

Після кожної зміни запускай `npm run fmt`, `npm run lint`, `npm run test` і `npm run build`, а якщо змінено `firestore.rules`, модель даних, `tests/rules/` чи `api/` — ще й `npm run test:rules`. Задача не завершена, поки вони не проходять без помилок і попереджень.

## Лінтинг і форматування

- Конфіги: `oxlint.config.ts` і `.oxfmtrc.json` у корені проєкту.
- Oxlint: плагіни `typescript`, `react`, `jsx-a11y`, `import`, `unicorn`, `vitest`, `oxc`; категорія `correctness` — `error`, `suspicious` — `warn`; `options.typeAware: true`.
- Обов'язково увімкнені type-aware правила для промісів (`typescript/no-floating-promises`, `typescript/no-misused-promises`): виклики Firestore асинхронні, і забутий `await` чи необроблена помилка — найчастіший баг.
- Правила хуків React — `error`.
- Межі шарів і модулів, `composition.ts` і корінь композиції, місця Firebase SDK і `effect` (розділи «Структура» і «Шари модуля») перевіряє `no-restricted-imports` в `oxlint.config.ts` (ADR-019, ADR-027, ADR-028); поля класів шарів — власне правило `layers/readonly-class-fields` (`lint/readonlyFieldsPlugin.ts`). Решта правил для папок — домовленість, без лінтера (ADR-028).
- Тест `lint/__tests__/boundaries.test.ts` (`npm run test`) лінтує фікстури `lint/__fixtures__/` конфігом проєкту й порівнює помилки з очікуваними. Нова чи змінена межа — фікстура й рядок у тесті.
- `typescript/no-explicit-any` — `error` (REQ-TECH-11).
- Явні типи повернення (розділ «Код») перевіряє `typescript/explicit-function-return-type` — `error` зі строгими опціями (усі `allow*` вимкнені), тож і для inline callbacks.
- Попередження Oxlint теж ламають `npm run lint` (`options.denyWarnings`). Версія `oxlint` зафіксована: перед оновленням див. ADR-013.
- Попередження виправляй у коді. Вимикати правило коментарем (`oxlint-disable`) можна лише як виняток: коли попередження хибне або виправлення гірше за проблему. Поруч обов'язково пояснення, чому це необхідно. Вимикати правила для всього проєкту в `oxlint.config.ts` можна лише через ADR.
- Не форматуй код вручну і не сперечайся з форматером — стиль визначає лише `oxfmt`.

## Структура

```
src/
  app/              # маршрути, навігація, реєстрація модулів, захист маршрутів (вхід)
    registry/       # типи реєстру модулів (маршрути з рівнем доступу, навігація, секції налаштувань), start/reset і зв'язка auth → household → модулі (ADR-018)
    layout/         # кореневий макет (підказка оновлення) і макет з нижньою панеллю (шари viewmodels/components)
    access/         # захист маршрутів за рівнем доступу (шари viewmodels/components)
    settings/       # екран «Налаштування» із секцій модулів (шари viewmodels/components)
    error/          # екран помилки рендеру на кореневому маршруті (шари viewmodels/components)
    pwa/            # service worker і підказка оновлення (шари api/stores/viewmodels/components)
    connectivity/   # стан мережі (navigator.onLine і події) для захисту маршрутів та індикатора офлайну (шари api/stores)
    composition/    # корінь композиції createApp(): stores, реєстр модулів, маршрути, роутер, контейнер viewmodels (ADR-027, ADR-028)
  modules/
    auth/           # вхід, вихід, профіль
    household/      # домогосподарство, запрошення, учасники (та сама структура; services/ — batch створення й приєднання, utils/ — код запрошення й перевірка імен)
    chemicals/      # побутова хімія
      api/          # доступ до даних: лише Firebase SDK і DTO
      mappers/      # класи складного мапінгу DTO ↔ сутність (ChemicalMapper)
      stores/       # стан модуля: клас XxxStore з readonly state (Zustand)
      viewmodels/   # логіка екранів: класи XxxViewModel
      components/   # відображення
      index.ts      # публічний інтерфейс для інших модулів і app/: екрани й типи
      composition.ts # класи api, маппера, store й viewmodels — лише для кореня композиції (ADR-028)
      entities/     # сутності модуля, лише типи (ChemicalItem)
      types/        # типи запитів і допоміжні, лише типи (NewChemicalItem, ChemicalCategory)
      consts/       # константи модуля, без типів (CHEMICAL_CATEGORIES)
      dto/ schemas/ # як у shared/, якщо модулю потрібні свої (auth/dto: AuthUserDto)
    pharmacy/       # аптечка (та сама структура)
    maintenance/    # регулярне обслуговування (та сама структура)
    shopping/       # список покупок (та сама структура)
  shared/
    firebase/       # лише ініціалізація Firebase (getFirebase() → db, auth) і snapshotOptions
    api/            # базові класи api, спільні для модулів (ItemsApi — позиції в households/{id}/items, ADR-028)
    entities/       # сутності застосунку, лише типи (Item, Household, UserProfile, AuthUser)
    types/          # типи запитів і допоміжні, лише типи (Status, ModuleId, Public)
    consts/         # константи, без типів (STATUSES, MODULE_IDS)
    schemas/        # Effect Schema документів Firestore з простими перетвореннями (ItemSchema, TimestampToDate)
    dto/            # типи DTO, похідні від схем, без значень (ItemDto = ItemSchema["Encoded"])
    ui/             # спільні компоненти (Button, Spinner, Badge, ItemTable)
    hooks/          # спільні хуки інтерфейсу для shared/ui і components/ (useLongPressTooltip)
    viewmodel/      # базовий клас ViewModel, контейнер viewmodels і хук useViewModel (ADR-028)
    utils/          # дати, форматування, decodeOrThrow
  test/             # налаштування тестового середовища Vitest (ADR-014)
firestore.rules     # правила безпеки
tests/rules/        # тести firestore.rules на емуляторі (npm run test:rules, ADR-017)
lint/               # власне правило Oxlint layers/readonly-class-fields і тест меж над __fixtures__/ (ADR-028)
firebase.json       # хостинг (ADR-024), емулятори (порти); .firebaserc — demo-проєкт demo-inventarization, аліас prod → inventarization-d70af
firebase.test.json  # емулятори для npm run test:rules: власні порти (ADR-017)
```

- Папки `entities/`, `types/`, `consts/`, `dto/`, `schemas/`, `mappers/` з'являються в модулі лише тоді, коли потрібні (REQ-TECH-12).
- Папки без шару (домовленість; лінтер тут перевіряє лише Firebase SDK і `effect`, ADR-028): `entities/` — сутності, `types/` — типи запитів і допоміжні, `dto/` — типи DTO, похідні від схем; усі три — лише типи, імпортують лише `import type` і не імпортують шарів. `consts/` — константи без типів. `schemas/` — Effect Schema з простими перетвореннями (`firebase/firestore` — лише для `Timestamp`). `shared/utils/` — чисті функції без шарів. `effect` — лише в `schemas/`, `mappers/` і `shared/utils/` (REQ-TECH-12, REQ-TECH-13).
- Модуль не імпортує внутрішні файли іншого модуля — лише його `index.ts` або `shared/`. `composition.ts` модулів і фіч імпортує лише `app/composition/`, а сам корінь композиції — лише `src/main.tsx` і тести: решта застосунку не дістає класів api і stores (ADR-028).
- Новий модуль додається новою папкою в `modules/` з тими ж шарами і реєстрацією в `app/`, без змін в інших модулях.
- Наскрізні функції всередині `app/` (наприклад, `app/pwa/`) мають ті самі папки шарів, що й модулі: `api/`, `stores/`, `viewmodels/`, `components/`. Одна одну вони імпортують, як і модулі, лише через свій `index.ts`; класи для кореня композиції віддають через `composition.ts`.

## Шари модуля

Залежності йдуть лише в один бік:

`components → viewmodels → stores → (api, mappers, services)`

Шар може звертатися тільки до шару праворуч від себе. Пропускати шари не можна: компонент не читає store напряму, viewmodel не викликає Firestore (REQ-TECH-09, ADR-027).

Api, mappers, services, stores і viewmodels — класи; залежності — у конструкторі, екземпляри створює корінь композиції `app/composition/`. Як це працює (readonly-поля і Zustand, `ViewModel`, `useViewModel`, контейнер і `provide`, чисті методи в рендері) — ADR-028. Правила:

- Поля класів `readonly` (лінтер: `layers/readonly-class-fields`), сетерів немає. Змінне поле — лише службове `#private`, якого не читає рендер (відписка, керування service worker). Стан, який бачить інтерфейс, — лише в Zustand. Змінних на рівні модуля зі станом у шарах немає.
- Один viewmodel на екран; крім екранів — лише елементи оболонки з логікою (захист маршрутів, макети, підказка оновлення) і секції налаштувань модулів (`settingsSection`). Дрібні компоненти отримують дані й обробники через props.
- Параметри екрана (`itemId` з адреси) компонент бере хуком роутера й передає: `useViewModel(ItemViewModel, itemId)`. Viewmodel стан роутера сам не читає.
- Підписки Firestore живуть лише в stores: viewmodel нічого не відкриває й не закриває.

**api/** — доступ до даних.

- Клас `new ChemicalsApi(db)`, `new AuthApi(auth)` (ADR-021, ADR-028) з методами читання/запису і підписки (`subscribe(householdId, onChange)`, `setStatus(id, status)`).
- Лише Firebase SDK: єдиний шар, де імпортується SDK (крім `shared/api/`, `shared/firebase/` і `Timestamp` у `schemas/`). Читає й пише DTO (типи з `dto/`), підписка віддає сирі дані (`snapshot.data(snapshotOptions)`, Firebase `User`); під час запису сам ставить `serverTimestamp()`.
- Api над позиціями (`items`) наслідує `ItemsApi` із `shared/api/`: у базовому класі — шлях до колекції, `add`, підписка на переданий запит і `waitForPendingWrites`; у класі модуля — лише його запит. `shared/api/` імпортують лише `api/` модулів (ADR-028).
- Не знає сутностей, схем, мапперів і `effect`. Ніякої логіки інтерфейсу і стану.

**services/** — дії, що координують кілька записів чи кроків.

- Використовуються лише коли дія має кілька кроків (наприклад, створення домогосподарства одним batch); store передає їм дію, а service викликає api.
- Не імпортують stores, viewmodels, components, schemas, Firebase SDK чи `effect`.

**mappers/** — перетворення DTO ↔ сутність.

- Класи без стану в модулі, якому належить сутність: `ChemicalMapper { toEntity(id, raw: unknown): ChemicalItem | null; toDto(item: NewChemicalItem): NewItemDto }`, `AuthMapper`.
- Декодують через схеми з `schemas/` і роблять те, що незручно в схемі: кілька джерел, значення за замовчуванням, умови, відкидання пошкоджених документів (ADR-025), звуження категорії.
- Правило: просте перетворення одного поля в одне (`Timestamp` → `Date`, перелік) — у схемі; складне — у класі маппера. Без Firebase SDK.

**stores/** — стан модуля.

- Клас `XxxStore`: дані модуля, стан завантаження, помилки, статус синхронізації — у приватному Zustand-store; назовні лише читання `state` (`getState`, `subscribe`), змінюють стан дії — методи-стрілки.
- Конструктор `new XxxStore(api, mapper)`: api й маппери — лише як типи (`import type`; api, який тест підміняє об'єктом, — `Public<XxxApi>`), реалізації передає корінь композиції. Схеми й `effect` store не імпортує — лише через маппер.
- Підписується на api (onSnapshot), перетворює дані маппером і оновлює стан; відписується при виході з акаунта.
- Прості налаштування вигляду store зберігає через `persist` із Zustand, без власного api (ADR-028).
- Ніяких обчислень для екранів (фільтрів, сортувань, підрахунків) — це робота viewmodel.

**viewmodels/** — уся логіка екранів.

- Клас на кожен екран, що наслідує `ViewModel<View, Params>` з `shared/viewmodel/`: `new ChemicalsListViewModel(store, router)`. Store — лише як тип; навігація — `router.navigate()` з конструктора, без `useNavigate`.
- `createView()` — готовий знімок `view`: дані для відображення, вже відфільтровані, відсортовані, пораховані й відформатовані. Обчислення — методи класу, а не окремі `*Logic.ts`. Обробники — методи-стрілки (`toggleStatus`, `markBought`).
- Новий клас — рядок `provide(XxxViewModel, (…params) => new XxxViewModel(…, …params))` у `app/composition/appContainer.ts`.

**components/** — лише відображення.

- Отримують усе з viewmodel (екранні компоненти) або через props (дрібні компоненти). Екранний компонент: `const [view, vm] = useViewModel(XxxViewModel, …params)`; читає `view`, передає `vm.method` в обробники; у рендері викликає лише чисті методи `vm` (ADR-028).
- Без бізнес-логіки, без обчислень дат і статусів, без викликів api чи store.
- Дозволено: локальний стан суто інтерфейсу (відкрите меню, текст у полі до збереження).

## Дані (Firestore)

- Структура:
  - `households/{householdId}` — `name`, `ownerId`, `memberIds: string[]`, `inviteCode` (8 символів без 0/O, 1/I; незмінний), `createdAt`
  - `households/{householdId}/items/{itemId}` — позиції всіх модулів (поле `module`); `inCart: boolean` — спільна відмітка «у кошику», у старих документах поля може не бути (= `false`)
  - `households/{householdId}/maintenanceTasks/{taskId}`
  - `users/{uid}` — `displayName`, `householdId` (незмінний: профіль створюється лише разом із членством, OUT-02)
  - `invites/{code}` — `householdId`, `updatedAt`, `updatedBy`; id документа — код запрошення (ADR-029)
- Домогосподарство створюється одним batch: `households/{id}` + `invites/{code}` + `users/{uid}` (ADR-029).
- Кожен документ має `updatedAt` (serverTimestamp) і `updatedBy` (uid).
- Статус `ok` знімає відмітку: хто ставить `ok`, тим самим записом ставить `inCart: false`; `ok` з `inCart: true` правила відхиляють (REQ-DATA-08).
- Конфлікти: перемагає остання зміна. Оновлюй лише змінені поля (`updateDoc`), а не весь документ, щоб одночасні зміни різних полів не затирали одна одну.
- Офлайн: `initializeFirestore` з `persistentLocalCache` і `persistentMultipleTabManager`. Запис не чекає підтвердження сервера — інтерфейс оновлюється одразу.
- Дати без часу — ISO-рядки `YYYY-MM-DD`; моменти часу — `Timestamp` у Firestore і `Date` у доменних типах (перетворює схема `TimestampToDate` у `shared/schemas/`, ADR-023, ADR-027).
- Статуси — тип-об'єднання `'ok' | 'low' | 'urgent'`, без «магічних» рядків у коді.
- Не зберігай у Firestore похідні значення (прострочено/не прострочено) — їх рахує viewmodel.

## Безпека

- `firestore.rules`: читати й писати дані домогосподарства може лише користувач, чий uid є в `memberIds`. Приєднання — лише з правильним `inviteCode`.
- Будь-яка зміна моделі даних — разом з оновленням `firestore.rules` і тестами правил на емуляторі.
- Конфіг Firebase (apiKey тощо) — у змінних середовища `VITE_FIREBASE_*`, файл `.env.local` не комітиться.

## Автентифікація

- Перша версія — лише вхід через Google (ADR-010). Вхід за посиланням на пошту (email link) відкладено: повертаємося до нього, якщо Google не працює надійно на iPhone у встановленому застосунку.
- На iOS у режимі standalone вхід через Google може не повернутися в застосунок, тому перевірка на реальному iPhone обов'язкова (AUTH-02). Проєктуй `AuthApi` так, щоб другий спосіб входу додавався без переробки екрана входу і store.
- Сесія зберігається між запусками; вихід очищає store і відписується від усіх підписок.

## Код

- TypeScript strict, без `any`. Якщо тип невідомий — `unknown` і перевірка.
- У кожній репозиторній реалізації у файлах `.ts` і `.tsx` — у застосунку, тестах, fixtures, скриптах і конфігурації — функції, методи, стрілочні функції та inline callbacks мають явний тип повернення. Не застосовуй це до згенерованого чи зовнішнього коду, а також до конструкторів, setter-ів і сигнатур без реалізації, де TypeScript не дозволяє анотацію повернення. Для спільних типів використовуй `types/` або `entities/`, не створюй зайвих локальних aliases.
- Де лежать сутності, типи, константи, DTO, схеми й маппери — розділ «Структура».
- Функціональні компоненти та хуки. Один компонент — один файл, до ~150 рядків; більший — розбивай.
- Логіка — у viewmodels, ніколи в компонентах.

## React 19

- React Compiler увімкнений (babel-plugin-react-compiler у Vite) і сам мемоізує компоненти. Не пиши `useMemo`, `useCallback` і `React.memo` вручну, якщо немає виміряної проблеми з продуктивністю.
- Код має відповідати правилам React (чисті компоненти, хуки лише на верхньому рівні, без мутації props і state) — інакше компілятор пропустить компонент. Правила React Compiler в Oxlint — `error`.
- `ref` передається як звичайний prop. `forwardRef` не використовувати.
- Контекст: `<Context>` замість `<Context.Provider>`.
- Метадані сторінки (`<title>`, `<meta>`) — прямо в компонентах екранів, без сторонніх бібліотек.
- Форми: для відправки використовуй `action` і `useActionState` / `useFormStatus`, якщо це спрощує стан завантаження й помилок. Обробник дії все одно живе у viewmodel.
- `useOptimistic` не потрібен для даних Firestore — офлайн-кеш і так оновлює інтерфейс миттєво.
- Без застарілих API: `defaultProps` у функціональних компонентах, string refs, `ReactDOM.render`.
- Назви змінних і функцій англійською, тексти інтерфейсу українською. Тексти UI — в `shared/i18n/uk.ts`.
- Без зайвих залежностей. Перед додаванням бібліотеки поясни, навіщо вона, і чи можна обійтися без неї.
- Не залишай закоментований код, `console.log` і невикористані імпорти.

## Інтерфейс

- Mobile-first: зони дотику не менше 44×44 px, нижня навігація, основні дії — під великим пальцем.
- iOS Safari: враховуй `env(safe-area-inset-*)`, `viewport-fit=cover`, `apple-touch-icon`, відсутність hover; поля вводу з `font-size` не менше 16px (інакше Safari масштабує сторінку).
- Кольори статусів: зелений — є, жовтий — мало, червоний — немає. Колір не єдиний індикатор: завжди є текст або іконка.
- У картці позиції, під полями, показуй, хто і коли востаннє її змінив («Оля, вчора»); у списку — ні. Після MVP (CHEM-04). `updatedAt` і `updatedBy` записуй завжди, з першого тікета.
- Індикатор офлайн-режиму. Індикатор несинхронізованих змін — після MVP (CHEM-11).
- Світла й темна тема через CSS-змінні та `prefers-color-scheme`.
- Видалення — з підтвердженням або можливістю скасувати.
- Порожні стани мають зрозумілий текст і дію.

## Тести

- viewmodels — обов'язково, без React: `new XxxViewModel(store, fakeRouter)` над справжнім store з підміненим api; стан задають відповіді api чи дії store (`setState` назовні недоступний), для `app/` — `createFakeAppStores()` (`app/composition/__tests__/`). Перевіряй `getSnapshot()` і методи (ADR-028).
- stores: `new XxxStore(fakeApi, new XxxMapper())` — підмінений api і справжній маппер, без `vi.mock` (завантаження, помилки, оновлення даних, ADR-027, ADR-028).
- schemas: повні, відсутні, пошкоджені й невідомі поля документа; mappers — лише те, що понад схему (звуження, відкидання пошкодженого, значення за замовчуванням), і запис; `decodeOrThrow` — текст помилки.
- `firestore.rules`: тести на Firebase Emulator з `@firebase/rules-unit-testing`; обов'язково перевір, що чужий користувач не має доступу.
- api: клас `new XxxApi(db/auth)` і тест `*.emulator.test.ts`, що створює його над емулятором зі звичайним Firebase SDK; перевіряє сирі дані й запити, без мапперів (ADR-021, ADR-027, ADR-028).
- components: лише ключові сценарії (перемикання статусу, відмітка «куплено») з підміненим контейнером (`<ViewModelContainerContext value>` з тестовою реєстрацією viewmodel; фабрика контейнера — у `viewmodels/__tests__/`, бо компонент не імпортує stores навіть у тесті).
- Тести лежать у папці `__tests__` всередині папки з кодом, який вони перевіряють: `utils/dates.ts` → `utils/__tests__/dates.test.ts` (`.test.tsx` для JSX; REQ-TEST-05). Там же — спільні для тестів допоміжні файли без `.test` (`stores/__tests__/fakeAuthApi.ts`). API Vitest імпортуй явно (`import { describe, expect, it } from "vitest"`). Тести йдуть у часовому поясі `Europe/Kyiv` (ADR-014).

## Як працювати

- Перед великою зміною коротко опиши план і зачекай підтвердження.
- Роби невеликі зміни, кожна — одна логічна задача.
- Не змінюй модулі, яких не стосується задача.
- Якщо вимога неоднозначна — спитай, а не вгадуй.

## Документація і процес

Документи в `docs/`:

- `BRIEF.md` — початковий бриф (не змінюється).
- `REQUIREMENTS.md` — вимоги з ID (`REQ-…`) і відкриті питання (`Q-…`).
- `DECISIONS.md` — архітектурні рішення (ADR); на початку — зміст: номер, назва і статус кожного ADR.
- `TICKETS.md` — відкриті тікети (⬜, 🔄, ⏸) і таблиця епіків.
- `TICKETS-DONE.md` — архів виконаних тікетів (✅).
- `modules/<модуль>.md` — документація модуля (шаблон — `modules/chemicals.md`).
- `GUIDE.md` — інструкція: Firebase, локальний запуск, деплой, встановлення (з'являється в SETUP-05).

Правила:

- Кожен тікет виконує окремий агент з чистим контекстом (REQ-PROC-03). Основна сесія не робить тікет сама: вона ставить агенту задачу, у якій є все потрібне без опори на попередню розмову (ID тікета, ADR і документи, що стосуються задачі, відомі обмеження середовища), а потім перевіряє результат і звітує власнику.
- Агент тікета і рев'юери читають лише те, що стосується їхньої зони: свій тікет у `docs/TICKETS.md` (пошуком за ID, а не весь файл), вимоги з його переліку (пошуком за ID у `docs/REQUIREMENTS.md`), ADR, на які посилаються тікет і потрібні розділи `CLAUDE.md` (через зміст `docs/DECISIONS.md`), `docs/modules/<модуль>.md` модулів, які змінюють, і код своєї зони. Решту — лише якщо без цього не обійтися.
- На початку кожної сесії переглянь статуси в `docs/TICKETS.md` і візьми перший тікет зі статусом ⬜, у якого виконані залежності (якщо я не вказав інший).
- Перед роботою встанови статус 🔄, після завершення — ✅. Тікет зі статусом ✅ переноситься без змін тексту в `docs/TICKETS-DONE.md`, під той самий епік.
- Тікет не завершено, поки не виконано всі критерії готовності, включно з оновленням `docs/modules/<модуль>.md`.
- Документацію модуля пиши коротко: як і чому працює, а не переказ коду.
- Якщо під час роботи з'являється нова задача — додай її окремим тікетом, не розширюй поточний.
- Нове архітектурне рішення — новий запис у `docs/DECISIONS.md` і рядок у його змісті; якщо рішення змінює старий ADR, онови і його статус у змісті.
- `docs/REQUIREMENTS.md` не змінюй без мого підтвердження.
- Якщо тікет посилається на відкрите питання `Q-…` без відповіді — спитай перед початком, не приймай пропозицію за замовчуванням мовчки.
- Один тікет — один коміт (або кілька, але з ID тікета в повідомленні: «CHEM-03: ...»).
- Після кожного тікета — два рев'ю окремими агентами з чистим контекстом: перше — оптимальна архітектура (шари, межі модулів, залежності, відповідність ADR), друге — зайвий код і чистота коду (дублювання, мертвий код, надмірні абстракції й залежності, читабельність). Рев'юери нічого не змінюють, лише звітують. Виправлення робить окремий агент, після чого перевірки запускаються знову.
- Не комітити без рев'ю власника. Агент тікета лише залишає зміни в робочій копії. Основна сесія показує їх власнику разом з підсумком обох рев'ю і комітить тільки після його згоди.

## Не робити зараз

Push-сповіщення, кілька домогосподарств на одного користувача, ролі з різними правами. Архітектура має залишати для них місце.

Поточний обсяг — MVP: усе, що позначене ⏸ у `docs/REQUIREMENTS.md` і `docs/TICKETS.md`, не реалізуй і не закладай наперед (поля, правила, екрани), поки тікет не відновлено.
