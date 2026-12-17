# Модуль: Домогосподарство (`household`)

**Статус модуля:** 🔄 в роботі (HOUSE-01 ✅)
**Вимоги:** REQ-DATA-01, REQ-DATA-04, REQ-DATA-05, REQ-SEC-01, REQ-TEST-04, REQ-HOUSE-01…03; REQ-HOUSE-04 ⏸
**Тікети:** HOUSE-01 … HOUSE-04 у MVP; HOUSE-05 ⏸ ([TICKETS.md](../TICKETS.md), виконані — [TICKETS-DONE.md](../TICKETS-DONE.md))

> Документ пишеться коротко: **як і чому** працює модуль, а не переказ коду. Оновлюється в кожному тікеті модуля.

## Призначення

Домогосподарство об'єднує двох людей і їхні дані. Учасник — той, чий uid є в `memberIds`: на цьому тримається доступ до всіх даних (`firestore.rules`). Екрани (онбординг, приєднання, налаштування) додадуть HOUSE-02…04; HOUSE-01 — лише модель і правила.

## Модель даних

- Сутності `Household` і `UserProfile` лежать у `shared/entities/`, бо `householdId` і `memberIds` потрібні всім модулям даних. Моменти часу в них — `Date`, у Firestore — `Timestamp` (ADR-023).

### Схеми (`shared/schemas/`, `shared/dto/`, ADR-026, ADR-027)

- Документи описують схеми Effect Schema (`HouseholdSchema`, `UserProfileSchema`; `Timestamp` → `Date` у схемі), типи DTO — `shared/dto/`. Маппери-класи з'являться в модулі `household` з першим споживачем (HOUSE-02) і декодуватимуть `snapshot.data()` через `decodeOrThrow` (`shared/utils/`).
- **Пошкоджене або відсутнє поле — помилка** з адресою документа, назвою поля й причиною від Effect. Значення за замовчуванням сховали б пошкодження, а для `memberIds` чи `householdId` ще й підмінили б, хто має доступ.
- `UserProfileSchema` описує й службові поля; сутність `UserProfile` їх не має, тож маппер HOUSE-02 вирішить, чи перевіряти їх під час читання.
- Маппер store викликає всередині `next`-callback `onSnapshot`, тож його помилка в error-callback **не потрапляє**. Тому store (HOUSE-02) обгортає виклик маппера у try/catch і показує помилку. Для позицій — інакше (ADR-025).
- Api читає `snapshot.data(snapshotOptions)` (`shared/firebase/snapshotOptions.ts`, `serverTimestamps: "estimate"`): запис, ще не підтверджений сервером (офлайн), має замість `serverTimestamp()` локальний час, а не `null`.
- Запис: маппер дає поля документа без службового часу, а `createdAt`/`updatedAt` (`serverTimestamp()`) ставить api (ADR-027). Часткові оновлення пишуть змінені поля разом з `updatedAt`/`updatedBy`.

### Правила (`firestore.rules`)

- Профіль перевіряє `householdId` через `getAfter`, а не `get`: у HOUSE-02 домогосподарство й профіль створюються одним batch, і до нього домогосподарства ще немає.
- `updatedAt == request.time` (і `createdAt` при створенні), бо REQ-DATA-05 вимагає час «після будь-якого запису»: клієнт пише `serverTimestamp()`, і офлайн-запис отримує час сервера під час синхронізації.
- `inviteCode` незмінний; формат не перевіряється (лише рядок до 32 символів): Q-11 ще без відповіді.
- Ліміти довжини (`displayName` ≤ 40, `name` ≤ 60, `inviteCode` ≤ 32) не дають записати довільно великі рядки в обхід інтерфейсу.
- Знайти чужі домогосподарства не можна: читання дозволене лише тому, хто є в `memberIds` документа, тож запит по колекції (наприклад, за `inviteCode`) відхиляється.

## Екрани і сценарії

_Заповнюється в HOUSE-02…04: онбординг, приєднання за кодом, налаштування з кодом запрошення._

## Логіка

_Заповнюється в HOUSE-02, HOUSE-03: генерація й нормалізація коду запрошення, валідація онбордингу._

## Store і підписки

_Заповнюється в HOUSE-02: підписка на `users/{uid}` і поточне домогосподарство, `reset` при виході._

## Особливі випадки і обмеження

- Приєднання за кодом (HOUSE-03) додасть до `allow update` домогосподарства окрему умову через `||`: не-учасник додає саме себе в `memberIds` з правильним кодом. Профіль того, хто приєднується, пройде правило `users`: `getAfter` побачить його в `memberIds` у тому ж batch.
- Заборона мати друге домогосподарство (OUT-02) — у HOUSE-02/HOUSE-03.
- Учасники не бачать профілі одне одного: імена для «Оля, вчора» — після MVP (CHEM-04, HOUSE-05).

## Тести

- Схеми — `shared/schemas/__tests__/household.test.ts`, `shared/schemas/__tests__/userProfile.test.ts`, `decodeOrThrow` — `shared/utils/__tests__/decodeOrThrow.test.ts` (`npm run test`).
- Правила — `tests/rules/households.test.ts`, `tests/rules/users.test.ts`, спільне — `tests/rules/helpers.ts` (`npm run test:rules`): учасник, чужий і неавтентифікований користувач, незмінні поля, типи й ліміти, `updatedBy`/`updatedAt`, видалення, batch домогосподарство + профіль.

## Історія змін

| Тікет    | Що змінилося                                                                                                                   |
| -------- | ------------------------------------------------------------------------------------------------------------------------------ |
| HOUSE-01 | Типи `Household` і `UserProfile`, конвертери, правила `users` і `households`, тести                                            |
| SETUP-12 | Конвертери замінено схемами Effect Schema (`shared/dto/`) і мапперами (`shared/mappers/`)                                      |
| SETUP-13 | Схеми — у `shared/schemas/`, типи — у `shared/dto/`; маппери-функції прибрано до HOUSE-02, `decodeOrThrow` — у `shared/utils/` |
