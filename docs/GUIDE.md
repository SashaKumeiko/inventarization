# Інструкція

Практичні кроки для власника: встановлення на телефон, локальний запуск з емуляторами, [створення проєкту Firebase](#створення-проєкту-firebase) і [деплой на Netlify](#деплой-на-netlify).

## Встановлення на телефон

Застосунок встановлюється з браузера, без магазину застосунків. Потрібна адреса застосунку з HTTPS — домен Netlify (див. [Деплой на Netlify](#деплой-на-netlify)). Після першого відкриття з мережею застосунок запускається й без інтернету.

### Android (Chrome)

1. Відкрийте адресу застосунку в **Chrome**.
2. Натисніть меню **⋮** у правому верхньому куті.
3. Оберіть **«Встановити застосунок»**. У деяких версіях Chrome пункт називається «Додати на головний екран» → «Встановити».
4. Підтвердьте встановлення. Іконка **«Запаси»** з'явиться на головному екрані й у списку застосунків.

Chrome може й сам запропонувати встановлення банером унизу екрана.

### iPhone (Safari)

1. Відкрийте адресу застосунку в **Safari**.
2. Натисніть кнопку **«Поділитися»** (квадрат зі стрілкою вгору) на нижній панелі.
3. Прогорніть список дій і оберіть **«На початковий екран»**.
4. Назву «Запаси» можна лишити. Натисніть **«Додати»**.
5. Запускайте застосунок з іконки на початковому екрані, а не з Safari: так він відкривається на весь екран, без панелей браузера.

Встановлений застосунок на iPhone має окреме від Safari сховище, тож вхід в акаунт у Safari не переноситься в застосунок.

### Оновлення

Коли виходить нова версія, застосунок завантажує її у фоні й показує внизу підказку **«Доступна нова версія»**. **«Оновити»** перезапускає застосунок з новою версією, **«Пізніше»** ховає підказку до наступного запуску. Сам застосунок ніколи не перезавантажується.

### Перевірка на комп'ютері

У `npm run dev` service worker вимкнений. Щоб перевірити встановлення й офлайн:

1. `npm run build`, потім `npm run preview` і відкрийте показану адресу в Chrome. Без `.env.local` з реальним конфігом сторінка покаже помилку конфігу Firebase, тож збирайте так: `npm run build -- --mode emulators`. Така збірка бере demo-конфіг і працює з емуляторами (запустіть `npm run emulators`, див. нижче); `npm run preview` прапорець режиму не потребує. Звичайна `npm run build` до емуляторів не підключається ніколи.
2. DevTools → **Application** → **Manifest**: назва, іконки, помилок немає.
3. **Application** → **Service workers**: статус «activated and is running».
4. **Network** → **Offline**, перезавантажте сторінку: застосунок відкривається.

### Іконка застосунку

Джерело іконки — `assets/icon.svg`. Після зміни запустіть `npm run icons`: PNG-файли в `public/` згенеруються заново (ADR-016).

## Локальний запуск з емуляторами

Емулятори Firebase (Auth і Firestore) працюють на комп'ютері, тож для розробки не потрібен ні реальний Firebase-проєкт, ні інтернет. Дані живуть лише в демо-проєкті `demo-inventarization` і зникають після зупинки емуляторів (ADR-017).

### Що потрібно

- **Node.js 26** (версія в `.nvmrc`) і npm.
- **Java 21 або новіша** — на ній працюють емулятори. Перевірка: `java -version`.
- **firebase-tools** окремо встановлювати не треба: він є в залежностях проєкту, і команди нижче викликають його самі. Вхід у Firebase (`firebase login`) для емуляторів не потрібен.
- Після клонування репозиторію: `npm install`.

### Змінні середовища

- Для емуляторів нічого налаштовувати не треба: `npm run dev:emulators` бере demo-значення з файлу `.env.emulators`.
- `.env.local` потрібен лише для реального Firebase-проєкту: див. [Запуск з реальним проєктом](#запуск-з-реальним-проєктом). `.env.local` не комітиться.
- Якщо змінної бракує, застосунок замість екрана показує повідомлення з її назвою.

### Команди

1. В одному терміналі: `npm run emulators`. Запускає емулятори; інтерфейс емуляторів — http://127.0.0.1:4000 (користувачі Auth і документи Firestore).
2. У другому терміналі: `npm run dev:emulators`. Відкрийте показану адресу (зазвичай http://localhost:5173): застосунок працює з емуляторами.
3. Зупинка — `Ctrl+C` в обох терміналах.

Порти: Auth — 9099, Firestore — 8080, інтерфейс — 4000 (`firebase.json`). Якщо порт зайнятий, емулятор не запуститься й назве порт у повідомленні.

### Вхід з емулятором

Відкривайте застосунок саме на `http://localhost:5173`, а не `127.0.0.1`: застосунок підключається до емулятора Auth через `localhost`, і на іншій адресі браузер не дасть завершити вхід (ADR-022). Емулятор Auth слухає `127.0.0.1`, тож браузер має відкотитися з `localhost` на IPv4 (Chrome робить це сам); якщо вхід не з'єднується з емулятором, вкажіть для `auth` у `firebase.json` `"host": "localhost"`.

1. `npm run emulators` і `npm run dev:emulators`, відкрийте http://localhost:5173 — застосунок переведе на `/login`.
2. **«Увійти через Google»**: кнопка показує «Входимо…», і відкривається сторінка емулятора «Sign-in with Google.com».
3. **Add new account** → **Auto-generate user information** → **Sign in with Google.com** (або оберіть створений раніше акаунт).
4. Застосунок повертається й відкриває стартову сторінку. Користувач видно в http://127.0.0.1:4000/auth.
5. Перезавантажте сторінку або закрийте й знову відкрийте вкладку: застосунок відкривається без входу (сесія зберігається).
6. Скасування: на сторінці емулятора натисніть «Назад» у браузері — на `/login` кнопка знову активна, помилки немає.

### Тести на емуляторах

`npm run test:rules` сам запускає емулятори Firestore і Auth, проганяє тести `firestore.rules` (`tests/rules/`) і api-модулів (`*.emulator.test.ts`) і зупиняє емулятори. Окремо запускати емулятори не треба, але Java потрібна. Звичайні тести (`npm run test`) працюють без Java й емуляторів.

## Створення проєкту Firebase

Реальний проєкт уже створено: **`inventarization-d70af`** (аліас `prod` у `.firebaserc`). **Не виконуйте `npx firebase use prod`**: тоді емулятори й тести правил працюватимуть з реальним проєктом. Кроки нижче — у [Firebase Console](https://console.firebase.google.com/), проєкт `inventarization-d70af`.

### Веб-застосунок і конфіг

1. **Project settings** (шестерня) → **General** → **Your apps** → **Add app** → **Web** (`</>`).
2. Назва — будь-яка (наприклад, «Запаси»). **Firebase Hosting не вмикайте**: хостинг — Netlify.
3. З показаного `firebaseConfig` потрібні 4 значення: `apiKey`, `authDomain`, `projectId`, `appId`. Їх завжди можна знову побачити в **Project settings → Your apps → SDK setup and configuration → Config**.

### Firestore

1. **Build → Firestore Database → Create database**, редакція **Standard**.
2. Розташування — `eur3` (мультирегіон Європа; база проєкту вже створена в ньому). **Змінити його потім не можна.**
3. Режим — **production**: усе закрито, поки не опубліковано правила з репозиторію (наступний крок).

### Authentication

1. **Build → Authentication → Get started**.
2. **Sign-in method → Google → Enable**, оберіть **Project support email** → **Save**.

Щоб вхід через Google працював на сайті Netlify, потрібні ще проксі, `authDomain` і redirect URI — див. [Вхід через Google на Netlify](#вхід-через-google-на-netlify).

### Публікація правил

Правила з `firestore.rules` публікуються вручну після кожної їх зміни (після того, як Firestore створено):

1. Один раз: `npx firebase login` під акаунтом власника проєкту.
2. `npm run deploy:rules` — публікує лише правила Firestore у проєкт `prod` (`inventarization-d70af`).

Перед публікацією правил проганяйте `npm run test:rules`.

### Запуск з реальним проєктом

1. Скопіюйте `.env.example` у `.env.local` (він не комітиться).
2. Заповніть усі змінні з `.env.example` значеннями з конфігу веб-застосунку.
3. `npm run dev`: застосунок працює з реальними даними.

У `.env.local` лишайте `VITE_FIREBASE_AUTH_DOMAIN=inventarization-d70af.firebaseapp.com` (значення з конфігу Firebase), а не домен Netlify: локально проксі `/__/auth/*` немає, і з доменом Netlify вхід вів би на чужий сайт. Через це на `localhost` вхід через Google з реальним проєктом може не завершитися (ADR-022). Вхід перевіряйте з емуляторами або на сайті Netlify.

## Деплой на Netlify

Застосунок — статичні файли. Netlify збирає їх з приватного репозиторію GitHub і публікує за HTTPS. Налаштування збірки, SPA-redirect і заголовки кешування — у `netlify.toml`; решту налаштовують в інтерфейсі Netlify один раз. Деплої витрачають кредити безкоштовного тарифу, тому публікується лише `main` (ADR-007).

### Підключення репозиторію

1. [Netlify](https://app.netlify.com/) → **Add new project → Import an existing project → GitHub**.
2. Дайте застосунку Netlify на GitHub доступ до приватного репозиторію `SashaKumeiko/inventarization` (можна лише до нього).
3. Гілка — `main`. Команду збірки, папку й версію Node Netlify бере з `netlify.toml`: поля не змінюйте.
4. До першого деплою додайте змінні (розділ нижче). Без них збірка впаде з повідомленням, яких змінних бракує: це навмисна перевірка у `vite.config.ts`.

### Лише `main`: без deploy previews і branch deploys

**Project configuration → Build & deploy → Continuous deployment → Branches and deploy contexts → Configure**:

- **Production branch:** `main`.
- **Branch deploys:** **Deploy only the production branch**.
- **Deploy Previews:** **Don't deploy pull requests**.

Натисніть **Save**. Тепер кожен push у `main` публікує нову версію, інші гілки й pull request не збираються.

### Змінні Firebase

**Project configuration → Environment variables → Add a variable** — ті самі чотири змінні, що в `.env.example`, зі значеннями з `.env.local`.

Область (scope) — щонайменше **Builds**, значення однакові для всіх контекстів. **Не позначайте їх як «Contains secret values»**: конфіг Firebase вбудовується у збірку й видимий у браузері (захищають дані правила Firestore), а сканер секретів Netlify зупинить збірку, знайшовши значення в `dist`. Якщо збірка все одно зупиняється через сканер (він може впізнати ключ `AIza…` сам), додайте змінну `SECRETS_SCAN_SMART_DETECTION_OMIT_VALUES`, значення якої — сам ключ (те саме, що у `VITE_FIREBASE_API_KEY`, рядок `AIza…`). Крайній варіант — вимкнути цю перевірку змінною `SECRETS_SCAN_SMART_DETECTION_ENABLED` зі значенням `false`.

Після зміни змінних перезапустіть збірку: **Deploys → Trigger deploy**.

### Authorized domains у Firebase Auth

Вхід через Google працює лише на доменах зі списку Firebase:

1. Адреса сайту — в Netlify, **Project overview** (вигляду `назва.netlify.app`). Назву можна змінити в **Project configuration → General → Project details → Change project name**: тоді змініть і домен у Firebase.
2. Firebase Console → **Authentication → Settings → Authorized domains → Add domain** → точний домен `назва.netlify.app`, без `https://`. Шаблони на кшталт `*.netlify.app` Firebase не підтримує.

### Вхід через Google на Netlify

Вхід іде через `signInWithRedirect`, і службові сторінки входу Firebase мають відкриватися з домену застосунку (ADR-022). Для цього три кроки; домен застосунку — `inventarization-tlkv.netlify.app`.

1. **Проксі** вже є в `netlify.toml`: `/__/auth/*` → `https://inventarization-d70af.firebaseapp.com/__/auth/:splat` зі статусом 200. Правило стоїть перед SPA-правилом `/*`: Netlify бере перше правило, що підходить. Змінюючи проєкт Firebase, змініть адресу в правилі. Перевірка після деплою: `https://inventarization-tlkv.netlify.app/__/auth/handler` відкриває порожню сторінку (не застосунок).
2. **`authDomain`.** Netlify → **Project configuration → Environment variables** → `VITE_FIREBASE_AUTH_DOMAIN` → значення `inventarization-tlkv.netlify.app` (без `https://` і `/`). Потім **Deploys → Trigger deploy**: значення вбудовується під час збірки. Інші змінні не змінюйте.
3. **Redirect URI.** [Google Cloud Console](https://console.cloud.google.com/), проєкт `inventarization-d70af` → **APIs & Services → Credentials** → **OAuth 2.0 Client IDs** → **Web client (auto created by Google Service)** → **Authorized redirect URIs → Add URI** → `https://inventarization-tlkv.netlify.app/__/auth/handler` → **Save**. Наявний `https://inventarization-d70af.firebaseapp.com/__/auth/handler` не видаляйте: його використовує `npm run dev`. Зміна діє через кілька хвилин.

Домен застосунку має бути й в Authorized domains Firebase (розділ вище). Якщо змінюєте домен Netlify, змініть усі три місця. Помилка `redirect_uri_mismatch` на сторінці Google означає, що бракує кроку 3; «Вхід через Google для цієї адреси не налаштовано» в застосунку — домену немає в Authorized domains.

### Перевірка

1. Відкрийте `https://назва.netlify.app`: застосунок відкривається, вхід через Google працює.
2. Встановіть застосунок на Android і iPhone — див. [Встановлення на телефон](#встановлення-на-телефон). На iPhone перевірте вхід саме у встановленому застосунку (AUTH-02):
   1. Запустіть застосунок з іконки на початковому екрані (не з Safari) → **«Увійти через Google»** → оберіть акаунт Google.
   2. Застосунок має повернутися сам і відкрити стартову сторінку, а не лишитися на `/login` чи відкритися в Safari.
   3. Закрийте застосунок повністю (змахніть його з перемикача застосунків) і запустіть знову: вхід зберігся.
   4. Ще раз з `/login`: на сторінці Google закрийте вхід чи поверніться назад — помилки немає, кнопка знову активна.
   5. Те саме на Android у встановленому застосунку (кнопка «Назад» системи замість закриття).
