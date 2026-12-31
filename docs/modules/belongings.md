# Модуль: Речі (`belongings`)

**Статус модуля:** 🔄 в роботі (BEL-01 — модель і правила; BEL-02 — сторінка з розділами; BEL-03 — додавання, картка й видалення)
**Вимоги:** REQ-BEL-01…06, REQ-DATA-02, REQ-DATA-05, REQ-DATA-09
**Тікети:** BEL-01 … BEL-04 ([TICKETS.md](../TICKETS.md), виконані — [TICKETS-DONE.md](../TICKETS-DONE.md))

> Документ пишеться коротко: **як і чому** працює модуль, а не переказ коду. Оновлюється в кожному тікеті модуля.

## Призначення

Те, що є вдома, але не витрачається: одяг і взуття, гігієна, техніка, документи, іграшки, інше. Без статусів, кількості й покупок; з цих речей збирають «Валізу» (епік TRIP).

## Модель даних

- Річ — документ у спільній `households/{householdId}/items` (ADR-032): `name`, `module`, `category`, `updatedAt`, `updatedBy` — і нічого більше (REQ-DATA-09). Поле «Чиє» — у BEL-04 (Q-24), поки не закладене.
- Категорії розділу як тип — `BelongingCategoryOf<S>` (`types/sections.ts`); `BelongingCategory` — об'єднання всіх розділів. `sectionCategories(section)` і `findSectionCategory(section, id)` (`utils/sectionCategories.ts`) — категорії розділу і звуження рядка до них; ними користуються маппер і viewmodel.
- `module` — розділ: `BELONGING_SECTIONS` (`consts/sections.ts`) у порядку нижньої панелі (Q-25): `clothes`, `hygiene`, `electronics`, `documents`, `toys`, `otherBelongings`. Категорії кожного розділу (Q-23) — `BELONGING_CATEGORIES` (`consts/categories.ts`), у кожного є `other`. Обидва переліки й кольори плашок — з каталогу ([catalog.md](catalog.md)).
- Розділи окремо від `MODULE_IDS` (модулі запасів). Тому `ItemSchema` речі не декодує, і список покупок та модулі запасів їх відкидають без окремого фільтра (REQ-BEL-02).
- `BelongingSchema` (`schemas/`) декодує документ, невідомі поля відкидає. `BelongingMapper`: пошкоджений документ — `null`, store його відкидає (ADR-025); категорія не зі свого розділу — `other`. `toDto` пише лише поля речі, `updatedAt` ставить api (`serverTimestamp()`).
- `firestore.rules` (`isValidBelonging`): рівно п'ять полів, назва до 80 символів, `module` незмінний. Статус, пріоритет, кількість, `shoppingQuantity` й `inCart` у речі відхиляються. Розділ і категорію правила перевіряють під час створення й зміни категорії, зокрема власні — [catalog.md](catalog.md).

## Store і підписки

`BelongingsApi extends ItemsApi<NewBelongingDto, BelongingChangesDto>` — один запит `module in BELONGING_SECTIONS` на всі розділи; додавання, зміна лише змінених полів — назви й категорії (`updateItem`, ADR-009), видалення й очікування записів — у базовому `ItemsApi`.

`BelongingsStore` — речі всіх розділів, завантаження й помилки; розділ — фільтр viewmodel екрана. Підписку відкриває `start` з реєстру модулів (запис `belongings` у `appModules.ts`), закриває `reset`. Поведінка завантаження — як в `InventoryStore`: порожній кеш — `awaitingServer`, 10 с без сервера — `loadFailed`, після першої відмови підписки — повтор після `waitForPendingWrites`. Додавання повертає, чи підтвердив сервер, і після відмови зберігає назву (`rejectedName`); зміна й видалення не чекають сервера, відмова — `editFailed`.

## Сторінка «Речі» (BEL-02)

- Сторінка `belongings` у реєстрі (ADR-030) і пункт меню між «Запасами» й «Валізою»; пункт веде на перший розділ. Нижня панель — шість розділів у порядку Q-25, двома групами зі стрілками (ADR-031); розділи модуль дає записом `nav` зі сторінкою `belongings` (ADR-033), іконки розділів — типові з каталогу ([catalog.md](catalog.md)).
- Один маршрут `BELONGINGS_ROUTE` (`/belongings/:section?`) і один екран `BelongingsSectionScreen` на всі розділи: компонент бере розділ з адреси й передає в `useViewModel`, тож новий розділ — новий екземпляр viewmodel і порожній пошук. Адреси розділів — `BELONGING_SECTION_PATHS`, побудовані з `BELONGING_SECTIONS`; перший розділ — `BELONGINGS_START_PATH`: на нього ведуть пункт меню і адреса без розділу чи з невідомим.
- `BelongingsSectionViewModel` фільтрує речі спільного store за розділом, сортує й рахує стан екрана (завантаження, офлайн без кешу, помилка з повтором, порожній розділ) так само, як списки запасів. Пошук за назвою — спільна частина `ListSearch` (REQ-UX-09).
- Сортування — заголовками «Назва» і «Категорія» (як REQ-CHEM-07): новий стовпець — за зростанням, повторний дотик міняє напрям; категорії — у порядку розділу (Q-23), за рівності — за назвою. Типово — за назвою. Вибір один на всі розділи й зберігається на телефоні (`BelongingsListSettingsStore`, `persist`); невідоме збережене значення замінюється типовим. Кнопки «Сортувати» немає: рядки не змінюються на місці, тож порядок завжди актуальний.
- Таблиця — власна `BelongingsTable` (назва й плашка категорії) зі спільними `SortableHeader`, `ItemName`, `Badge` і стилями `ItemTable` через `composes`: `ItemTable` вимагає статус, пріоритет і кількість у рядку. Підписи розділів і категорій — `uk.belongings.sections`, `uk.categories.belongings`; кольори плашок — `BELONGING_CATEGORY_TONES`.

## Додавання, картка й видалення (BEL-03)

- «+» у шапці відкриває панель швидкого додавання: лише назва й категорія розділу (REQ-UX-08, REQ-BEL-03), типова — перша категорія розділу. Порожній розділ пропонує «Додати першу річ» — ту саму панель. Підтвердження як у запасах: «Додано», «синхронізується» після 5 с без сервера, «збережеться, коли з'явиться мережа» без мережі; відмова сервера — повідомлення з назвою. Цей стан — спільна частина viewmodel `AddFeedback` (`shared/viewmodel/`, як `ListSearch`, ADR-028), її використовує й `InventoryListViewModel`.
- Дотик до назви відкриває картку: назва й категорія розділу, «Зберегти» активна після зміни. Viewmodel пише лише поля, змінені відносно значень на момент відкриття (ADR-009), тож чужа зміна іншого поля не затирається; категорію не з розділу речі не пише. Річ видалив інший учасник — картка закривається.
- Видалення — кошиком у картці; замість полів картка питає «Видалити «…» назавжди?», і лише підтвердження видаляє (стан підтвердження — у viewmodel). Відмова зміни чи видалення — повідомлення над таблицею (`editFailed` store).
- Назву перевіряє спільний `itemNameError` (`shared/utils/itemValidators.ts`): обов'язкова, до 80 символів.
- Форма й картка — власні `BelongingAddForm` і `BelongingEditorSheet` зі спільними `Sheet`, `TruncatedSelect`, `FormFeedback`, `Button` і стилями картки запасів через `composes`: `AddItemForm`, `ItemEditorSheet` і `ItemFields` запасів мають статус, потребу й кількість. У «Документах» — ті самі два поля, без номерів і файлів (REQ-BEL-05).

## Особливі випадки і обмеження

- Видалення речі зі списків валізи (REQ-BEL-06) — TRIP-05.
- Поле «Чиє» — BEL-04.

## Тести

- `schemas/__tests__/belonging.test.ts`, `mappers/__tests__/BelongingMapper.test.ts`, `stores/__tests__/BelongingsStore.test.ts` (`npm run test`).
- `viewmodels/__tests__/BelongingsSectionViewModel.test.ts` (фільтр розділу, сортування, пошук, стани), `viewmodels/__tests__/BelongingsSectionEditing.test.ts` (категорії розділу, додавання з усіма станами, картка зі зміненими полями, видалення з підтвердженням), `components/__tests__/BelongingsSectionScreen.test.tsx` (сортування заголовком, «Додати першу річ» і додавання, картка й видалення з підтвердженням, невідомий розділ); сторінка й панель — `app/layout/viewmodels/__tests__/AppLayoutViewModel.test.ts`, `app/__tests__/routes.test.tsx`, `app/composition/__tests__/appModules.test.ts` (`npm run test`).
- Речі не потрапляють у покупки: `shopping/mappers/__tests__/ShoppingMapper.test.ts`, `shopping/stores/__tests__/ShoppingStore.test.ts` (`npm run test`).
- `api/__tests__/BelongingsApi.emulator.test.ts`, `tests/rules/belongings.test.ts` (`npm run test:rules`).

## Історія змін

- BEL-01 — модель, правила, api, маппер і store.
- BEL-02 — сторінка «Речі»: пункт меню, нижня панель з шістьма розділами, таблиця розділу з сортуванням і пошуком.
- BEL-03 — швидке додавання, картка речі й видалення з підтвердженням; типи категорій розділу; спільна частина viewmodel `AddFeedback`.
