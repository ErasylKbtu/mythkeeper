# MythKeeper — путеводитель по проекту

Этот файл объясняет **где что лежит** и **как всё работает** — от клика пользователя до записи в базу.
Подробные формулы и модели данных — в [SPEC.md](SPEC.md), инструкции по запуску и API — в [README.md](../README.md).

- Сайт: https://mythkeeper.vercel.app
- Репозиторий: https://github.com/ErasylKbtu/mythkeeper

---

## 1. Проект в двух словах

Пользователь изучает **бестиарий** из 111 мифических существ (12 мифологий), строит **вольеры** в своём заповеднике, **заселяет** в них существ (с проверкой совместимости) и **проживает дни**: счастливые существа приносят доход, несчастные могут сбежать.

Три связанных ресурса (как требует задание):

```
Существо (каталог, наш API)  ──creatureId──▶  Жилец (Firestore)  ──enclosureId──▶  Вольер (Firestore, CRUD)
```

Плюс: профиль заповедника (монеты, день), журнал дней, избранное.

## 2. Запуск

```powershell
npm install          # один раз
npm run dev          # сайт + API на http://localhost:5173
npm test             # unit-тесты
npm run lint         # проверка кода
npm run build        # сборка в dist/
npm run preview      # запуск сборки (так проверяется PWA)
```

Ключи Firebase — в `.env.local` (не попадает в git; образец — `.env.example`). На Vercel те же 6 переменных заданы в Settings → Environment Variables.

---

## 3. Карта папок

```
MythKeeper/
├── api/              СЕРВЕР: функции Vercel (каталог существ)
├── shared/           общее для сервера и браузера: модель существа, справочники, подписи
├── src/              БРАУЗЕР: React-приложение
│   ├── main.jsx      точка входа
│   ├── app/          роутер, Redux store, «слушатели» (Firebase → Redux)
│   ├── domain/       правила игры — чистые функции без React и Firebase
│   ├── services/     всё, что ходит наружу: API, Firebase, Firestore, localStorage, кэш
│   ├── features/     Redux slices (глобальное состояние)
│   ├── hooks/        кастомные хуки
│   ├── components/   переиспользуемые UI-компоненты
│   ├── layouts/      общие каркасы страниц
│   ├── routes/       охрана маршрутов (только для вошедших / только для гостей)
│   ├── pages/        по одному файлу на страницу
│   └── styles/       CSS
├── tests/            unit-тесты (node:test)
├── public/           иконки PWA, favicon
├── docs/             SPEC.md (проект), GUIDE.md (этот файл)
├── firestore.rules   правила безопасности базы
├── vite.config.js    сборка, PWA, локальный API
├── vercel.json       настройки хостинга
└── eslint.config.js  правила проверки кода
```

**Главное правило архитектуры:** компоненты только рисуют и обрабатывают клики. Запросы, кэш, сохранение и правила игры — в `services/`, `hooks/` и `domain/`.

---

## 4. Что в каждой папке

### 4.1 `api/` — сервер (Vercel Serverless Functions)

Каждый файл в `api/` на Vercel становится отдельным адресом. Файлы и папки с `_` — не адреса, а вспомогательные.

| Файл | Что делает |
|---|---|
| `api/creatures/index.js` | `GET /api/creatures` — список с поиском, 8 фильтрами, сортировкой, пагинацией |
| `api/creatures/[id].js` | `GET /api/creatures/:id` — одно существо со всеми полями |
| `api/meta.js` | `GET /api/meta` — сколько существ у каждого значения фильтра («Казахская 11») |
| `api/export.js` | `GET /api/export` — весь бестиарий целиком, для офлайн-копии в браузере |
| `api/_data/creatures.js` | **данные**: 111 существ. id = позиция в списке → новых добавлять только в конец |
| `api/_lib/creaturesQuery.js` | **логика запросов**: проверка параметров, поиск, фильтры, сортировка, страницы |
| `api/_lib/http.js` | общая обёртка: только GET, ошибки 400/404/405/500, параметр `_delay` для демо |

Локально эти же функции запускает Vite (плагин `localApi` в `vite.config.js`), поэтому Vercel CLI не нужен.

### 4.2 `shared/creatureSchema.js`

Модель существа (JSDoc), все справочники (мифологии, биомы, рационы…), русские подписи (`LABELS`), площадь и корм по размеру, климат по биому, допустимые фильтры и размеры страниц. Используется **и сервером, и браузером** — поэтому правила одинаковые.

### 4.3 `src/app/` — сборка приложения

| Файл | Что делает |
|---|---|
| `router.jsx` | все маршруты, вложенность, layouts, ленивая загрузка 10 страниц (`React.lazy`) |
| `store.js` | Redux store: `auth`, `sanctuary`, `favorites`, `notifications` |
| `authListener.js` | Firebase сообщает «кто вошёл» → кладёт в Redux; создаёт профиль, если его нет |
| `sanctuaryListener.js` | при входе открывает **живые подписки** Firestore (профиль, вольеры, жильцы, журнал), при выходе закрывает и очищает |
| `favoritesListener.js` | избранное: гость → localStorage; вошёл → Firestore + перенос гостевого списка |
| `offlineBestiarySync.js` | после загрузки страницы в фоне сохраняет весь бестиарий в браузер |

### 4.4 `src/domain/` — правила игры (сердце проекта)

Чистые функции: получают данные, возвращают результат, ничего не сохраняют. Покрыты тестами.

| Файл | Что внутри |
|---|---|
| `constants.js` | **все числа**: 1000 монет на старте, цены заселения, доход, штрафы, части формулы комфорта, лимиты формы |
| `economy.js` | цена заселения, доход жильца, содержание вольера, «снимок» существа для жильца |
| `comfort.js` | `calcComfort` — комфорт 0–100 и список причин («Родной биом +10») |
| `compatibility.js` | `checkCompatibility` — можно ли заселить: 6 запретов + 6 предупреждений + прогноз |
| `simulation.js` | `simulateDay` — один день: корм/голод, счастье, настроения, побеги, доход, штрафы |
| `enclosureRules.js` | проверка формы вольера и предупреждения «жильцам станет хуже» |
| `dashboardStats.js` | `buildDashboard` — все числа для дашборда |
| `rng.js` | случайность «с зерном»: один и тот же день всегда даёт одинаковый результат |

### 4.5 `src/services/` — связь с внешним миром

| Файл | Что делает |
|---|---|
| `apiClient.js` | `getJson` — запрос к нашему API, понятные ошибки (`ApiError`) |
| `creaturesService.js` | список, карточка, meta; кэш в памяти на 1–10 минут; **при обрыве сети отвечает из офлайн-копии** |
| `creatureQueryParams.js` | URL ↔ объект запроса; нормализация (один поиск = одна строка) |
| `offlineBestiary.js` | офлайн-копия всего бестиария в Cache Storage + ответы из неё тем же кодом, что на сервере |
| `offlineCache.js` | читает, какие страницы существ сохранил Service Worker (для офлайн-страницы) |
| `firebase.js` | подключение Firebase: Auth и Firestore с офлайн-кэшем |
| `authService.js` | регистрация, вход, выход, слушатель, перевод ошибок Firebase на русский |
| `authValidation.js` | проверка форм (email, пароль 8+ с цифрой и спецсимволом), безопасный `redirect` |
| `profileService.js` | профиль `users/{uid}`: создание (1000 монет, день 1) и подписка |
| `enclosuresService.js` | вольеры: подписка, создание, изменение, снос (жильцы выпускаются в той же операции) |
| `residentsService.js` | подписка на жильцов |
| `sanctuaryService.js` | **бизнес-операции**: заселить, прожить день, выпустить, переселить, переименовать; журнал |
| `favoritesService.js` | избранное в Firestore + перенос гостевого |
| `guestStorage.js` | **единственное** место, где используется `localStorage` (избранное гостя) |
| `firestoreUtils.js` | превращение документов Firestore в обычные объекты, «нужен интернет», тексты ошибок |

### 4.6 `src/features/` — Redux slices

| Slice | Что хранит | Действия (thunks) |
|---|---|---|
| `auth/authSlice.js` | пользователь, статус `loading / authenticated / guest`, ошибка | `signUpUser`, `signInUser`, `signOutUser` |
| `sanctuary/sanctuarySlice.js` | профиль, вольеры, жильцы, журнал | создать/изменить/снести вольер, заселить, прожить день, выпустить, переселить, переименовать |
| `favorites/favoritesSlice.js` | избранное, источник `guest / user` | переключить ♡, заметка, удалить |
| `notifications/notificationsSlice.js` | всплывающие уведомления | `notify`, `dismiss` |

Данные заповедника в Redux приходят **только из подписок Firestore**; thunks лишь отправляют изменения.

### 4.7 `src/hooks/` — кастомные хуки

| Хук | Тип (по заданию) | Что делает |
|---|---|---|
| `useDebounce` | debounce | задерживает значение (поиск — 400 мс) |
| `useFetch` | загрузка данных | `{ data, loading, error, refetch }`, отмена старых запросов, защита от «поздних» ответов, повтор при возврате сети |
| `useCreatureQuery` | — | состояние каталога в URL (`useSearchParams`) |
| `useCreatures` / `useCreature` / `useCreaturesMeta` | загрузка данных | обёртки над `useFetch` |
| `useAuth` | — | всё про вход/выход для компонентов |
| `useForm` | — | значения формы, ошибки, когда их показывать, фокус на первую ошибку |
| `useSanctuary` | бизнес-логика | данные заповедника + все действия с ним |
| `useCompatibility` | бизнес-логика | отчёт совместимости существа со всеми вольерами (`useMemo`) |
| `useFavorites` | бизнес-логика | избранное одинаково для гостя и пользователя |
| `useOnlineStatus` | — | онлайн / офлайн / «снова онлайн» |
| `useInstallPrompt` | — | кнопка «Установить» для PWA |

### 4.8 `src/components/` — UI

| Папка | Компоненты |
|---|---|
| `ui/` | `FormField`, `Modal`, `ConfirmDialog`, `Toaster`, `Pagination`, `PageLoader`, `EmptyState`, `ErrorState` |
| `layout/` | `Header`, `Footer`, `OnlineBadge`, `UpdatePrompt` (новая версия PWA) |
| `creatures/` | `CreatureCard`, `CreatureAvatar`, `SearchBar`, `FilterPanel`, `SortControl`, `DangerMeter`, `RarityBadge`, `OfflineCopyNotice` |
| `enclosures/` | `EnclosureForm`, `EnclosureCard`, `SpaceBar`, `HappinessBar` |
| `residents/` | `ResidentRow`, `ResidentDialogs` (кличка, переселить, выпустить), `ResidentHistory` |
| `sanctuary/` | `SettlePanel`, `CompatibilityReport`, `LiveDayButton`, `DayReportDialog`, `JournalList` |
| `favorites/` | `FavoriteButton` (♡), `FavoritesList` |
| `dashboard/` | `StatTile`, `BarList`, `BalanceChart` |

### 4.9 `src/pages/`, `src/layouts/`, `src/routes/`

| Адрес | Страница | Кто видит |
|---|---|---|
| `/` | `HomePage` | все |
| `/about` | `AboutPage` | все |
| `/creatures` | `CreaturesPage` (каталог) | все |
| `/creatures/:id` | `CreatureDetailsPage` | все |
| `/favorites` | `FavoritesPage` | все |
| `/login`, `/signup` | `LoginPage`, `SignupPage` | только гости (`GuestOnlyRoute`) |
| `/dashboard` | `DashboardPage` | только вошедшие (`ProtectedRoute`) |
| `/enclosures`, `/enclosures/new`, `/enclosures/:id`, `/enclosures/:id/edit` | `EnclosuresPage`, `EnclosureFormPage`, `EnclosureDetailsPage` | только вошедшие |
| `/profile` | `ProfilePage` | только вошедшие |
| `/offline` | `OfflinePage` | все |
| всё остальное | `NotFoundPage` (404) | все |

Layouts: `RootLayout` (шапка, футер, уведомления — вокруг всего), `AuthLayout` (карточка для входа), `SanctuaryLayout` (подменю заповедника, день, монеты, «Прожить день»).

### 4.10 Остальное

| Файл | Зачем |
|---|---|
| `firestore.rules` | правила безопасности базы (публикуются в Firebase console → Firestore → Rules) |
| `vite.config.js` | React, локальный API, PWA (манифест, Service Worker, стратегии кэша), разбиение на чанки |
| `vercel.json` | все адреса, кроме `/api/*`, отдают `index.html` → работают прямые ссылки |
| `eslint.config.js` | правила кода; **запрещает `localStorage` в компонентах и страницах** |
| `pwa-assets.config.js` | генерация иконок PWA из `public/favicon.svg` |
| `tests/` | 85 тестов: API, правила игры, дашборд, формы входа, Redux, избранное, офлайн-копия |

---

## 5. Как всё работает

### 5.1 Запуск приложения

`index.html` → `src/main.jsx`:
1. Запускаются «слушатели»: заповедник, избранное, авторизация, офлайн-копия бестиария.
2. Рендерится `<Provider store>` (Redux) → `<RouterProvider>` (маршруты).
3. Firebase восстанавливает сессию из браузера → `authListener` пишет пользователя в Redux → `sanctuaryListener` и `favoritesListener` открывают подписки на его данные.

Пока Firebase не ответил, статус `loading` — защищённые страницы показывают «Проверяем вход…», а не выкидывают на логин.

### 5.2 Каталог: от ввода в поиск до карточек

```
ввод в SearchBar ─▶ useDebounce (400 мс) ─▶ setSearch ─▶ URL ?q=дракон
                                                           │
CreaturesPage ◀── useCreatureQuery читает URL (useSearchParams), нормализует
      │
      └─▶ useCreatures(queryString) ─▶ useFetch ─▶ creaturesService.listCreatures
                                                        │ кэш в памяти? → сразу ответ
                                                        └─▶ apiClient.getJson('/api/creatures?…')
                                                                 │
                                          сервер: api/creatures/index.js ─▶ creaturesQuery.js
```

- **URL — единственный источник правды**: обновил страницу, нажал «назад», отправил ссылку — фильтры на месте.
- **Нет лишних запросов**: одинаковый поиск = одинаковая строка → `useFetch` не перезапускается, а повтор берётся из кэша.
- **Гонки запросов**: старый запрос отменяется (`AbortController`), а если всё же ответил поздно — игнорируется по номеру запроса.
- **Без интернета**: если запрос упал из-за сети, `creaturesService` отвечает из офлайн-копии бестиария тем же кодом, что сервер, и страница показывает пометку «сохранённая копия». Онлайн все запросы идут только в API.

### 5.3 Регистрация и вход

```
SignupPage ─▶ useForm + validateSignup (проверка на лету)
          ─▶ useAuth().signUp ─▶ authSlice.signUpUser ─▶ authService.signUp
                ─▶ Firebase: создать пользователя, имя ─▶ profileService.ensureProfile (1000 монет, день 1)
GuestOnlyRoute видит «вошёл» ─▶ переход на ?redirect или /dashboard
```

Выход: `signOut` → слушатели закрывают подписки и очищают данные → на главную.
Ошибки Firebase переводятся на русский в `authService.authErrorMessage`.

### 5.4 Заповедник: как данные попадают на экран

```
Firestore users/{uid}/…  ──onSnapshot──▶  sanctuaryListener  ──dispatch──▶  sanctuarySlice
                                                                                  │
                         страницы ◀── useSanctuary() ◀── селекторы (активные жильцы, по вольерам)
```

Любое изменение (в этой вкладке, другой вкладке, на телефоне) приходит через подписку → экран обновляется сам. Firestore хранит копию в браузере, поэтому заповедник **читается офлайн**.

### 5.5 Вольеры (CRUD)

`EnclosureForm` → проверка `domain/enclosureRules.js` (площадь не меньше нужной жильцам, защита не ниже опасности, уникальное имя) → `useSanctuary().addEnclosure / saveEnclosure` → thunk → `enclosuresService` → Firestore. Успех — уведомление, ошибка — текст в форме. Снос — окно подтверждения; жильцы выпускаются **в той же пакетной операции**. Без интернета изменения не отправляются («Нужен интернет»), чтобы форма не зависла.

### 5.6 «Заселить» (бизнес-операция №1)

```
CreatureDetailsPage ─▶ SettlePanel ─▶ useCompatibility(creature)
                                         └─ для каждого вольера: domain/checkCompatibility
                                            → ошибки, предупреждения, прогноз комфорта, цена
нажал «Заселить» ─▶ settleCreature (thunk) ─▶ sanctuaryService.settleCreature
   └─ ТРАНЗАКЦИЯ Firestore: перечитать монеты и вольер с сервера → снова проверить правила
      → создать жильца, списать монеты, занять место, +1 к статистике
```

6 запретов: чужой биом, слабая защита, нет места, хищник + травоядное, не хватает монет, второе легендарное.

### 5.7 «Прожить день» (бизнес-операция №2)

```
LiveDayButton ─▶ simulateDay (thunk) ─▶ sanctuaryService.liveDay
   ├─ domain/simulateDay: корм → счастье к комфорту (на 50%) → настроение (10%) → побеги (счастье < 25)
   │                       → доход по счастью и редкости → расходы → штрафы
   └─ ТРАНЗАКЦИЯ: проверить, что день и монеты на сервере те же → записать жильцов, вольеры,
                  монеты, день+1 и запись журнала
DayReportDialog показывает отчёт; журнал виден в профиле, график — на дашборде
```

Случайность «с зерном» (`uid + день + жилец`): один и тот же день всегда даёт одинаковый результат — это удобно для тестов и защиты.

### 5.8 Избранное

- **Гость**: ♡ → `favoritesSlice` → `guestStorage` (localStorage).
- **Вошёл**: ♡ → Firestore `users/{uid}/favorites` (работает и офлайн — отправится при появлении сети).
- **При входе** гостевой список переносится в аккаунт (без дублей) и очищается из браузера.
- Заметки к каждому существу; страница `/favorites` и блок в профиле.

### 5.9 Дашборд

`DashboardPage` → `domain/buildDashboard(profile, enclosures, residents, journal)` → 6 показателей, график баланса за 14 дней, 3 разбивки. Клики: мифология → каталог с фильтром, вольер → страница вольера, уровень счастья → фильтр таблицы (`?happiness=risk` в URL).

### 5.10 PWA и офлайн

| Что | Где | Как |
|---|---|---|
| Манифест, иконки | `vite.config.js`, `public/` | приложение можно установить |
| Service Worker | генерирует vite-plugin-pwa | заранее кэширует всё приложение (все страницы) |
| Данные API | правило в `vite.config.js` | NetworkFirst: сначала сеть, без сети — сохранённый ответ |
| Весь бестиарий | `services/offlineBestiary.js` | копия в браузере; поиск и фильтры работают офлайн |
| Заповедник | Firestore | своя офлайн-копия |
| Офлайн-страница | `pages/OfflinePage.jsx` | показывается, если данных нет; говорит, что доступно |
| Индикатор | `OnlineBadge` + `useOnlineStatus` | «Офлайн» / «Снова онлайн» |
| Обновление | `UpdatePrompt` | «Доступна новая версия → Обновить», старый кэш удаляется |

Офлайн **не работают**: вход/регистрация, изменение вольеров, заселение, прожить день (кнопки объясняют почему).

### 5.11 Безопасность

React-охрана маршрутов только прячет страницы. Настоящая защита — `firestore.rules`:
- каждый читает и пишет **только** `users/{свой uid}/…`;
- новый заповедник — строго 1000 монет и день 1;
- монеты не уходят в минус, день растёт только на 1;
- у вольеров/жильцов/избранного проверяются поля и диапазоны;
- записи журнала нельзя изменить.

---

## 6. Где что менять — шпаргалка

| Хочу… | Файл |
|---|---|
| добавить существо | `api/_data/creatures.js` — **в конец списка** |
| изменить цены, доход, штрафы, формулу комфорта | `src/domain/constants.js` |
| изменить правила заселения | `src/domain/compatibility.js` |
| изменить ход дня | `src/domain/simulation.js` |
| добавить фильтр в каталог | `shared/creatureSchema.js` (`FILTER_FIELDS`, `LABELS`) + `FilterPanel` подхватит сам |
| добавить страницу | файл в `src/pages/` + строка в `src/app/router.jsx` |
| поменять цвета/шрифты | `src/styles/global.css` (переменные в начале файла) |
| поменять стратегию кэша PWA | `vite.config.js` → `workbox.runtimeCaching` |
| поменять правила базы | `firestore.rules` → потом **опубликовать** в Firebase console |
| ключи Firebase | `.env.local` и Vercel → Environment Variables |

После изменений: `npm run lint`, `npm test`, проверить в `npm run dev` → `git commit` → `git push` → Vercel обновит сайт сам.

---

## 7. Короткие ответы для защиты

- **Где серверный поиск?** `api/_lib/creaturesQuery.js`; браузер шлёт `/api/creatures?q=…&mythology=…&page=…`.
- **Как сделан debounce?** `hooks/useDebounce.js`, используется в `SearchBar` (400 мс).
- **Как защищено от гонок?** `hooks/useFetch.js`: `AbortController` + номер последнего запроса.
- **Почему фильтры не теряются при обновлении?** Они в URL (`useSearchParams`, `hooks/useCreatureQuery.js`).
- **Где глобальное состояние?** Redux Toolkit, `src/features/*`; локальное — `useState` в формах и меню.
- **Где бизнес-логика?** `src/domain/` — чистые функции с тестами; запись — транзакции в `services/sanctuaryService.js`.
- **Почему транзакции?** Чтобы двойной клик или вторая вкладка не потратили монеты дважды и не прожили день дважды.
- **Чем защищены чужие данные?** `firestore.rules`, а не React.
- **Где localStorage?** Только `services/guestStorage.js`; ESLint запрещает его в компонентах.
- **Как работает офлайн?** Service Worker (приложение и ответы API), офлайн-копия бестиария, кэш Firestore; офлайн-страница и индикатор.
- **Как инвалидируется кэш?** Новая сборка → новый Service Worker → «Обновить» → `cleanupOutdatedCaches`; данные API — NetworkFirst со сроком 7 дней; офлайн-копия бестиария — проверка версии раз в 6 часов; кэш в памяти — 1–10 минут.
