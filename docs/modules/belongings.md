# Модуль: Речі (`belongings`)

**Статус модуля:** 🔄 в роботі (BEL-01 — модель і правила; сторінки ще немає)
**Вимоги:** REQ-BEL-01…06, REQ-DATA-02, REQ-DATA-05, REQ-DATA-09
**Тікети:** BEL-01 … BEL-04 ([TICKETS.md](../TICKETS.md), виконані — [TICKETS-DONE.md](../TICKETS-DONE.md))

> Документ пишеться коротко: **як і чому** працює модуль, а не переказ коду. Оновлюється в кожному тікеті модуля.

## Призначення

Те, що є вдома, але не витрачається: одяг і взуття, гігієна, техніка, документи, іграшки, інше. Без статусів, кількості й покупок; з цих речей збирають «Валізу» (епік TRIP).

## Модель даних

- Річ — документ у спільній `households/{householdId}/items` (ADR-032): `name`, `module`, `category`, `updatedAt`, `updatedBy` — і нічого більше (REQ-DATA-09). Поле «Чиє» — у BEL-04 (Q-24), поки не закладене.
- `module` — розділ: `BELONGING_SECTIONS` (`consts/sections.ts`) у порядку нижньої панелі (Q-25): `clothes`, `hygiene`, `electronics`, `documents`, `toys`, `otherBelongings`. Категорії кожного розділу (Q-23) — `BELONGING_CATEGORIES` (`consts/categories.ts`), у кожного є `other`.
- Розділи окремо від `MODULE_IDS` (модулі запасів). Тому `ItemSchema` речі не декодує, і список покупок та модулі запасів їх відкидають без окремого фільтра (REQ-BEL-02).
- `BelongingSchema` (`schemas/`) декодує документ, невідомі поля відкидає. `BelongingMapper`: пошкоджений документ — `null`, store його відкидає (ADR-025); категорія не зі свого розділу — `other`. `toDto` пише лише поля речі, `updatedAt` ставить api (`serverTimestamp()`).
- `firestore.rules` (`isValidBelonging`): рівно п'ять полів, назва до 80 символів, категорія зі свого розділу, `module` незмінний. Статус, пріоритет, кількість, `shoppingQuantity` й `inCart` у речі відхиляються. Переліки в правилах дублюють `consts/`; розбіжність ловлять тести правил.

## Store і підписки

`BelongingsApi extends ItemsApi<NewBelongingDto, BelongingChangesDto>` — один запит `module in BELONGING_SECTIONS` на всі розділи; додавання, зміна лише змінених полів — назви й категорії (`updateItem`, ADR-009), видалення й очікування записів — у базовому `ItemsApi`.

`BelongingsStore` — речі всіх розділів, завантаження й помилки; розділ — фільтр майбутнього viewmodel (BEL-02). Підписку відкриває `start` з реєстру модулів (запис `belongings` у `appModules.ts`, поки без маршрутів), закриває `reset`. Поведінка завантаження — як в `InventoryStore`: порожній кеш — `awaitingServer`, 10 с без сервера — `loadFailed`, після першої відмови підписки — повтор після `waitForPendingWrites`. Додавання повертає, чи підтвердив сервер, і після відмови зберігає назву (`rejectedName`); зміна й видалення не чекають сервера, відмова — `editFailed`.

## Особливі випадки і обмеження

- Видалення речі зі списків валізи (REQ-BEL-06) — TRIP-05.
- Підписів розділів і категорій у `uk.ts` ще немає — з'являться разом з екранами (BEL-02).

## Тести

- `schemas/__tests__/belonging.test.ts`, `mappers/__tests__/BelongingMapper.test.ts`, `stores/__tests__/BelongingsStore.test.ts` (`npm run test`).
- Речі не потрапляють у покупки: `shopping/mappers/__tests__/ShoppingMapper.test.ts`, `shopping/stores/__tests__/ShoppingStore.test.ts` (`npm run test`).
- `api/__tests__/BelongingsApi.emulator.test.ts`, `tests/rules/belongings.test.ts` (`npm run test:rules`).

## Історія змін

- BEL-01 — модель, правила, api, маппер і store.
