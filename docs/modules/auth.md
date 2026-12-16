# Модуль: Автентифікація (`auth`)

**Статус модуля:** 🔄 в роботі (AUTH-01 ✅, AUTH-02 🔄)
**Вимоги:** REQ-AUTH-01, REQ-AUTH-04, REQ-TECH-04, REQ-TEST-02
**Тікети:** AUTH-01, AUTH-02, AUTH-05 у MVP; AUTH-03, AUTH-04 ⏸ (ADR-010) ([TICKETS.md](../TICKETS.md))

> Документ пишеться коротко: **як і чому** працює модуль, а не переказ коду. Оновлюється в кожному тікеті модуля.

## Призначення

Знає, чи увійшов користувач і хто він (`uid`, `email`, `displayName`). Від цього `app/` визначає рівень доступу до маршрутів (ADR-018). Вхід — через Google (AUTH-02, ADR-010), вихід додасть AUTH-05.

## Модель даних

У Firestore модуль нічого не зберігає. Доменний тип `AuthUser` лежить у `shared/models/`, бо `uid` потрібен іншим модулям; об'єкт Firebase `User` за межі `api/` не виходить. Так само коди помилок Firebase не виходять за межі `api/`: їх замінює доменний `SignInError` (`shared/models/signInError.ts`), який читають store і viewmodel.

## Екрани і сценарії

- `/login` (`LoginScreen`, рівень `public`) — назва застосунку, запрошення увійти і кнопка «Увійти через Google». Поки вхід триває, кнопка неактивна й показує «Входимо…»; помилка останньої спроби — текстом під кнопкою (`role="alert"`). Після входу захист маршрутів сам веде з `/login` далі.
- Захист маршрутів живе в `app/access/` (а не в модулі), бо лише `app/` знає рівні доступу й реєстр:
  - поки Firebase відновлює сесію (`loading`) — splash з назвою застосунку;
  - гість на чужому маршруті → `/login?from=<адреса>` (з заміною запису історії, тож «Назад» не повертає на закритий екран);
  - той, хто увійшов, на `/login` → адреса з `from`, якщо вона веде в цей застосунок (розбір через `URL`, той самий origin), інакше стартова сторінка.
- Адреса повернення — у параметрі запиту, а не в `state` React Router: вхід через redirect (AUTH-02) перезавантажує сторінку, і `state` історії не зберігся б, а адреса `/login?from=…` зберігається.

## Вхід через Google

- **Спосіб — `signInWithRedirect` через проксі на домені застосунку (ADR-022).** Netlify проксіює `/__/auth/*` на `firebaseapp.com` (`netlify.toml`), а `authDomain` на Netlify — домен застосунку; причини і чому не popup — в ADR. Якщо redirect на iPhone не спрацює, наступний крок — рішення власника про email link (AUTH-03, AUTH-04), а не тихий перехід на popup.
- `/__/firebase/init.json` не проксіюється: на Netlify цей шлях віддає `index.html` (SPA-правило), на `firebaseapp.com` — 404; службова сторінка за будь-якої помилки завантаження чи розбору продовжує вхід.
- Успішний вхід повідомляє та сама підписка `onAuthStateChanged` (після повернення з Google застосунок завантажується заново, і поки Firebase обробляє результат, видно splash). `getRedirectResult` у `start()` потрібен лише для помилки, з якою застосунок повернувся.
- Скасування входу користувачем — не помилка: api повертає `null` замість `SignInError`, і тексту немає.
- «Назад» зі сторінки Google відновлює `/login` з bfcache, а проміс redirect не завершується ніколи. Api ловить `pageshow` з `persisted` і повертає `null`, інакше кнопка лишилася б у стані завантаження.
- **Емулятор:** redirect іде на сторінку емулятора (вибір чи створення фейкового акаунта). Емулятор Auth підключено через `http://localhost:9099`, як і застосунок на `localhost:5173` (ADR-022).
- **`npm run dev` з реальним проєктом:** проксі немає, і вхід через redirect на `localhost` може не завершитися (ADR-022), тож вхід перевіряється з емулятором або на сайті Netlify.

## Логіка

- `viewmodels/loginLogic.ts` — `signInErrorMessage(error)` → текст з `uk.auth.signInErrors` або `null` (немає помилки).
- `api/signInError.ts` — `toSignInError(error)`: код Firebase → `SignInError`; скасування → `null`; невідомий код → `unknown`. Адреса чи провайдер не налаштовані (`unauthorized-domain`, `operation-not-allowed`) → `configuration` з окремим текстом, щоб помилку конфігурації було видно одразу.
- `app/access/viewmodels/accessLogic.ts` — `decideAccess({ status, routeAccess, location })` → `splash | allow | redirect`, чиста функція.
- `AuthStatus.signedIn` ≠ `AccessLevel.signedIn`: рівень `signedIn` — увійшов без домогосподарства (з HOUSE-02). До HOUSE-02 кожен, хто увійшов, — `member` (заглушка в `decideAccess`), тож екрани учасника після входу видно.

## Store і підписки

- `authStore`: `status: 'loading' | 'signedIn' | 'signedOut'` і `user: AuthUser | null`. Починає з `loading`.
- `signingIn` і `signInError` — стан спроби входу. Нова спроба скидає помилку; повторне натискання, поки вхід триває, нічого не робить. Помилка з результату redirect, що прийшла вже після початку нової спроби, відкидається.
- `start()` викликає `main.tsx`, а не `startModules` реєстру: стан входу визначає рівень доступу (ADR-018). Повторний виклик нічого не робить. Підписка `onAuthStateChanged` живе весь час роботи застосунку; вихід (AUTH-05) прийде через неї ж як `signedOut`, тож `reset` у модуля немає.
- Сесію між запусками зберігає сам Firebase Auth (IndexedDB), зокрема офлайн, тож `loading` триває мить.
- Api — фабрика `createAuthApi(auth)` і лінивий `getAuthApi()` (ADR-021).

## Особливі випадки і обмеження

- Головний ризик — iPhone у standalone-режимі: чи повертається вхід через Google у застосунок, показує лише перевірка на пристрої (блокувальний критерій AUTH-02).

## Тести

- Store з підміненим api (зокрема гонка помилки redirect з новою спробою), `decideAccess` і дерево маршрутів (`app/routes.test.tsx`) — у `npm run test`.
- `toSignInError`, `signInErrorMessage` і `useLoginViewModel` (справжній store над підміненим api: стан завантаження, тексти помилок, скасування, помилка з результату redirect) — у `npm run test`.
- `signInWithGoogle` і `getRedirectError` на емуляторі в `npm run test:rules` не тестуються: redirect — це навігація браузера, а тести на емуляторах ідуть у node. Вхід з емулятором перевіряється вручну за docs/GUIDE.md.
- `api/authApi.emulator.test.ts` (емулятор Auth) — у `npm run test:rules`, а не в `npm run test`.

## Історія змін

| Тікет   | Що змінилося                                                                                                                  |
| ------- | ----------------------------------------------------------------------------------------------------------------------------- |
| AUTH-01 | Api, store стану входу, екран `/login` без кнопки, захист маршрутів в `app/`, заглушка `signedIn` → `member` до HOUSE-02      |
| AUTH-02 | Вхід через Google (redirect через проксі `/__/auth/*` на Netlify), помилки входу українською, емулятор Auth через `localhost` |
