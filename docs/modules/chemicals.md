# Модуль: Побутова хімія (`chemicals`)

**Статус модуля:** 🔄 в роботі (CHEM-01 ✅)
**Вимоги:** REQ-CHEM-01…06, REQ-HOUSE-06, REQ-HOUSE-07, REQ-UX-01, REQ-UX-03…09, REQ-SYNC-01…03, REQ-OFF-03, REQ-OFF-04
**Тікети:** CHEM-01 … CHEM-12 ([TICKETS.md](../TICKETS.md), виконані — [TICKETS-DONE.md](../TICKETS-DONE.md)); у MVP — CHEM-01, 02, 03, 05, 07, 08

> Документ пишеться коротко: **як і чому** працює модуль, а не переказ коду. Оновлюється в кожному тікеті модуля.
> Цей файл — також шаблон для документації інших модулів (`auth.md`, `household.md`, `pharmacy.md` …).

## Призначення

_Заповнюється в CHEM-02._

## Модель даних

- Позиції всіх модулів — в одній підколекції `households/{householdId}/items`, модуль визначає поле `module` (REQ-DATA-02); хімія — `chemicals`. Сутність `Item` — `shared/entities/item.ts`, схема документа — `shared/schemas/item.ts` (`updatedAt`: `Timestamp` → `Date`), тип DTO — `shared/dto/item.ts`. Сутність модуля — `ChemicalItem` (`entities/chemicalItem.ts`): `Item` без `module` і з `category: ChemicalCategory`.
- У MVP усі поля, крім `inCart`, обов'язкові; необов'язкові (REQ-DATA-06) додадуть CHEM-09 і CHEM-12. Зайве поле чи видалене обов'язкове правила відхиляють.
- `inCart` — спільна відмітка «у кошику». Документи, записані до SHOP-01, її не мають: схема дає `false`, правила їх пропускають. Перехід на `ok` пише `inCart: false` тим самим записом, інакше правила його відхилять (REQ-DATA-08).
- `shared/` знає id модулів (`MODULE_IDS` — значення даних), але не їхні категорії: `category` в `Item` — рядок. Категорії хімії — `CHEMICAL_CATEGORIES`, доменна константа модуля в `consts/categories.ts` (ADR-025); підписи — `uk.chemicals.categories`.
- `ChemicalMapper` (`mappers/`, ADR-027) декодує документ схемою: пошкоджена позиція — `null`, store її відкидає (ADR-025); невідома категорія (могла записати новіша версія) — `"other"`. `toDto` пише нову позицію з `module: "chemicals"` без `updatedAt` — `serverTimestamp()` ставить api; зміни — `updateDoc` лише зі зміненими полями. Маппер підключить до store корінь композиції в CHEM-02.
- Перелік категорій, статусів і довжина назви в `firestore.rules` дублюють код (`CHEMICAL_CATEGORIES`, `STATUSES`, `ITEM_NAME_MAX_LENGTH`); розбіжність ловлять тести правил.
- Видалення заборонене, поки його не додасть CHEM-08: правила не дозволяють більше, ніж уміє застосунок.

## Екрани і сценарії

_Заповнюється в CHEM-02, CHEM-03, CHEM-06, CHEM-07, CHEM-08, CHEM-09: маршрути, що бачить користувач, основні дії._

## Логіка

_Заповнюється по ходу: що рахують методи класів viewmodels (`viewmodels/XxxViewModel.ts`, ADR-028) — групування, сортування, наступний статус, фільтри, кроки інвентаризації — і чому саме так._

## Store і підписки

_Заповнюється в CHEM-02 (після MVP — CHEM-11): що зберігає store, коли стартує й закінчується підписка, як скидається при виході, як відстежуються несинхронізовані зміни._

## Особливі випадки і обмеження

Індикатор офлайну (CHEM-05) належить оболонці `app/layout`, модуль про стан мережі не знає. Що бачить користувач — [GUIDE.md](../GUIDE.md#без-мережі).

_Заповнюється по ходу: одночасні зміни, видалена іншим учасником позиція, порожні стани, рішення щодо відкритих питань._

## Тести

- `mappers/__tests__/ChemicalMapper.test.ts`, `consts/__tests__/categories.test.ts`, `shared/schemas/__tests__/item.test.ts` (`npm run test`).
- `tests/rules/items.test.ts` (`npm run test:rules`).

## Історія змін

| Тікет    | Що змінилося                                                                                          |
| -------- | ----------------------------------------------------------------------------------------------------- |
| CHEM-01  | Тип `Item`, `Status`, `ModuleId`, категорії хімії, конвертер позиції, правила `items` і тести         |
| SETUP-12 | Конвертер позиції замінено схемою `ItemDtoSchema` і мапперами `itemFromDto`/`itemToDto` (ADR-026)     |
| SETUP-13 | Схема `ItemSchema` у `shared/schemas/`, `ChemicalMapper`, `ChemicalItem`, `NewChemicalItem` (ADR-027) |
| SHOP-01  | Поле `inCart` у схемі, сутності, маппері й правилах `items`                                           |
