# MythKeeper — Mythical Creature Sanctuary Manager

> Спецификация логики проекта (до начала кода).
> Всё, что описано здесь, потом переносится в README (API, модели данных, фичи).

**Идея в одном предложении:** пользователь изучает каталог из 110+ мифических существ разных народов, строит вольеры в своём заповеднике, заселяет в них существ с проверкой совместимости и проживает дни: существа становятся счастливее или несчастнее, приносят доход посетителями, а несчастные могут сбежать.

---

## 1. Архитектура и технологии

| Слой | Технология | Зачем |
|---|---|---|
| Frontend | React 19 + Vite + React Router 7 | SPA, вложенные маршруты, lazy loading |
| Глобальное состояние | Redux Toolkit | auth, заповедник, избранное (уже знакомо по HW8) |
| Каталог существ (API) | **Vercel Serverless Functions** (`/api/*`) + JSON-файл с данными | настоящий серверный поиск, фильтры, сортировка, пагинация через query-параметры |
| Авторизация | Firebase Authentication (email + пароль) | требование задания |
| Данные пользователя | Cloud Firestore + Security Rules | вольеры, жильцы, журнал, избранное; правила не дают читать чужие данные |
| PWA | vite-plugin-pwa (Workbox) | manifest, service worker, кэш |
| Хостинг | Vercel (HTTPS) | фронт и `/api` в одном деплое |

> GitHub Pages здесь не подходит: он не умеет запускать серверные функции `/api`.

### Три связанных ресурса

```
Creature (каталог, API, только чтение)          ← основная сущность, 110+ записей
    │ creatureId
    ▼
Resident (жилец заповедника, Firestore)         ← бизнес-операция «Заселить» / «Прожить день»
    │ enclosureId
    ▼
Enclosure (вольер, Firestore, полный CRUD)      ← вторая сущность
```

Плюс вспомогательные: `JournalEntry` (журнал дней), `Favorite` (избранное), `UserProfile` (бюджет, текущий день).

---

## 2. Модели данных

### 2.1 Creature — существо (каталог, API)

| Поле | Тип | Пример | Используется для |
|---|---|---|---|
| `id` | number | `42` | маршрут `/creatures/42` |
| `slug` | string | `"zheztyrnak"` | красивые ссылки (опционально) |
| `name` | string | `"Жезтырнак"` | поиск, сортировка |
| `nameOriginal` | string | `"Жезтырнақ"` | поиск |
| `mythology` | enum | `kazakh` | **фильтр** |
| `type` | enum | `spirit` | **фильтр**, иконка аватара |
| `habitats` | enum[] (1–2) | `["steppe","ruins"]` | **фильтр**, совместимость с биомом |
| `diet` | enum | `carnivore` | **фильтр**, правило «хищник–жертва» |
| `temperament` | enum | `aggressive` | конфликты соседей |
| `size` | enum | `medium` | **фильтр**, **сортировка**, нужная площадь, корм |
| `danger` | 1–5 | `5` | **фильтр (диапазон)**, **сортировка**, нужный уровень защиты |
| `rarity` | enum | `rare` | **фильтр**, **сортировка**, цена заселения, доход |
| `activity` | enum | `nocturnal` | **фильтр** |
| `social` | enum | `solitary` | счастье от соседей |
| `tempMin`, `tempMax` | number °C | `5`, `40` | счастье от температуры вольера |
| `feedCost` | number (монет/день) | `20` | **сортировка**, расходы |
| `description` | string | 1–3 предложения | страница деталей, поиск |
| `legend` | string | короткая легенда | страница деталей |
| `image`, `imageCredit`, `imageLicense` | string \| null | заполним позже | картинка и указание автора |

**Справочники (enum):**

- `mythology`: kazakh, turkic, japanese, chinese, slavic, celtic, greek, norse, arabian, mesoamerican, african, hindu
- `type`: beast, bird, dragon, spirit, humanoid, aquatic, insectoid
- `habitat` (он же биом вольера): steppe, mountains, forest, swamp, lake, sea, desert, tundra, caves, ruins
- `diet`: carnivore, herbivore, omnivore, ethereal (питается энергией и эмоциями)
- `temperament`: docile, neutral, territorial, aggressive
- `size`: tiny, small, medium, large, huge
- `rarity`: common, uncommon, rare, legendary
- `activity`: diurnal, nocturnal, crepuscular
- `social`: solitary, pair, herd

**Производные значения (считаются по справочникам, в JSON не хранятся):**

| size | нужная площадь (`spaceNeed`) |
|---|---|
| tiny | 20 м² |
| small | 50 м² |
| medium | 120 м² |
| large | 300 м² |
| huge | 800 м² |

| rarity | цена заселения | базовый доход в день |
|---|---|---|
| common | 50 | 15 |
| uncommon | 120 | 30 |
| rare | 250 | 60 |
| legendary | 500 | 120 |

**Объём данных:** 110–120 существ. Примерное распределение: казахские и тюркские 16, японские 15, славянские 12, греческие 12, кельтские 10, скандинавские 10, китайские 10, арабские и персидские 8, мезоамериканские 6, африканские 6, индийские 6.

### 2.2 Enclosure — вольер (Firestore, полный CRUD)

Путь: `users/{uid}/enclosures/{enclosureId}`

| Поле | Тип | Валидация |
|---|---|---|
| `name` | string | 3–40 символов, уникально в заповеднике пользователя |
| `biome` | enum habitat | обязательно |
| `area` | number м² | 50–5000 |
| `temperature` | number °C | от −40 до 60 |
| `security` | 1–5 | обязательно |
| `notes` | string | до 300 символов, необязательно |
| `residentCount` | number | ведётся сервисом, не вводится пользователем |
| `occupiedSpace` | number м² | ведётся сервисом |
| `createdAt`, `updatedAt` | timestamp | |

**Бизнес-правила CRUD:**
- **Update:** нельзя уменьшить `area` меньше `occupiedSpace` и нельзя поставить `security` ниже максимальной опасности жильцов. Ошибка показывается в форме.
- **Update `biome`/`temperature`:** разрешено, но форма предупреждает, у каких жильцов упадёт счастье.
- **Delete:** если в вольере есть жильцы, показывается подтверждение «Выпустить N существ на волю и удалить вольер?». При подтверждении жильцы получают `status: released`, затем вольер удаляется (одной batch-операцией).
- **Расходы:** содержание вольера стоит `security × 5` монет в день.

### 2.3 Resident — жилец (Firestore, результат бизнес-операции)

Путь: `users/{uid}/residents/{residentId}`

| Поле | Тип | Описание |
|---|---|---|
| `creatureId` | number | ссылка на каталог |
| `creature` | object | **снимок** нужных полей существа (name, type, habitats, diet, temperament, size, danger, rarity, social, tempMin, tempMax, feedCost). Нужен, чтобы симуляция и вольеры работали без запросов к API и офлайн |
| `enclosureId` | string \| null | |
| `nickname` | string | необязательное имя, можно менять |
| `happiness` | 0–100 | стартует с прогнозного комфорта |
| `status` | `active` \| `escaped` \| `released` | |
| `settledAt` | timestamp | |
| `settledDay` | number | день заповедника при заселении |
| `leftDay` | number \| null | день побега или выпуска |

### 2.4 UserProfile — заповедник пользователя

Путь: `users/{uid}`

| Поле | Начальное значение |
|---|---|
| `displayName`, `email`, `createdAt` | из регистрации |
| `coins` | 1000 |
| `day` | 1 |
| `stats.totalSettled`, `stats.totalEscaped`, `stats.totalReleased` | 0 |

### 2.5 JournalEntry — журнал дня

Путь: `users/{uid}/journal/{day}`

```js
{
  day: 7,
  income: 214, expenses: 135, penalties: 0, coinsAfter: 1342,
  fed: true,
  avgHappiness: 68,
  events: [
    { type: 'mood_up',  residentId, text: 'Жезтырнак в хорошем настроении (+8)' },
    { type: 'escape',   residentId, text: 'Жалмауыз кемпир сбежала! Штраф 120' },
  ],
  createdAt
}
```

### 2.6 Favorite — избранное

- **Гость:** массив `creatureId` в localStorage (ключ `mythkeeper:guest-favorites`). Доступ к localStorage только через `services/guestStorage.js`.
- **Пользователь:** `users/{uid}/favorites/{creatureId}` → `{ name, mythology, rarity, note, addedAt }`. Поле `note` редактируется, например «заселить в горный вольер».
- **При входе:** избранное гостя переносится в Firestore, а локальное очищается.

---

## 3. Бизнес-логика (сердце проекта)

Вся логика — **чистые функции** в `src/domain/`, без React и без Firebase. Их можно покрыть unit-тестами (`node --test`) и легко объяснить на защите.

### 3.1 Проверка совместимости — `checkCompatibility(creature, enclosure, neighbors, profile)`

Возвращает `{ errors: [], warnings: [], predictedComfort }`.

**Ошибки (блокируют заселение):**

| # | Правило | Сообщение |
|---|---|---|
| E1 | `enclosure.biome` должен входить в `creature.habitats` | «Жезтырнак живёт в: степь, руины. Биом вольера — горы» |
| E2 | `enclosure.security ≥ creature.danger` | «Нужна защита 5, у вольера 3» |
| E3 | `occupiedSpace + spaceNeed ≤ area` | «Не хватает места: нужно 120 м², свободно 80 м²» |
| E4 | хищник (`carnivore`) и травоядное (`herbivore`) не живут вместе (в обе стороны) | «Жезтырнак (хищник) и Тулпар (травоядный) несовместимы» |
| E5 | `profile.coins ≥ adoptionFee(rarity)` | «Не хватает монет: нужно 250, есть 180» |
| E6 | легендарное существо может жить в заповеднике только в одном экземпляре | «Самрук уже живёт в вашем заповеднике» |

**Предупреждения (заселить можно, но счастье будет ниже):**
- температура вольера вне диапазона `tempMin..tempMax`;
- одиночку (`solitary`) подселяют к соседям;
- стадное (`herd`) существо оказывается одно;
- два агрессивных или территориальных существа в одном вольере;
- ночное и дневное существо в одном вольере.

### 3.2 Комфорт — `calcComfort(resident, enclosure, neighbors)` → 0–100

```
comfort = 60
  + 10, если биом вольера — основная среда (habitats[0])
  + 10, если температура в диапазоне, иначе −2 за каждый градус вне диапазона (максимум −30)
  + 10, если свободной площади ≥ 50% (area ≥ 1.5 × occupiedSpace), −10 если < 10%
  социальность:
    solitary + есть соседи      → −15
    herd + соседей нет          → −15
    pair + ровно 1 сосед        → +10
  −10 за каждого агрессивного/территориального соседа, если само тоже aggressive/territorial
  −5, если есть сосед с другим режимом активности (день/ночь)
clamp(0, 100)
```

Прогноз комфорта показывается **до** заселения, в окне проверки совместимости.

### 3.3 Операция «Заселить» — `settleCreature(uid, creature, enclosureId, nickname?)`

1. Загрузить вольер и его активных жильцов.
2. `checkCompatibility(...)`: если есть errors, показать отчёт и остановиться.
3. **Firestore-транзакция:**
   - перечитать `users/{uid}` (coins) и вольер (`occupiedSpace`), повторно проверить E3 и E5, потому что данные могли измениться в другой вкладке;
   - `coins −= adoptionFee`;
   - создать Resident с `happiness = predictedComfort`;
   - вольер: `residentCount + 1`, `occupiedSpace + spaceNeed`;
   - `stats.totalSettled + 1`.
4. Toast «Жезтырнак заселён в вольер Ночная степь (−250 монет)», затем переход на страницу вольера.

**Другие операции с жильцом:**
- **Переселить** в другой вольер с той же проверкой совместимости.
- **Выпустить на волю:** `status: released`, место в вольере освобождается.
- **Переименовать:** изменить `nickname`.

### 3.4 Операция «Прожить день» — `simulateDay(uid)`

Детерминированная симуляция: случайность берётся из **seeded RNG** с зерном `hash(uid + day + residentId)`. Один и тот же день всегда даёт один и тот же результат. Это удобно для тестов и для объяснения на защите.

```
1. Загрузить профиль, вольеры и активных жильцов.
2. totalFeed   = Σ feedCost жильцов
   totalUpkeep = Σ (security × 5) по вольерам
   fed = coins ≥ totalFeed + totalUpkeep
3. Для каждого жильца:
     comfort = calcComfort(...)
     delta   = round((comfort − happiness) × 0.5)   // счастье плавно идёт к комфорту
     event   = rng < 0.10 ? ±8 (хорошее настроение / хандра) : 0
     hunger  = fed ? 0 : −20
     happiness = clamp(happiness + delta + event + hunger, 0, 100)
4. Побеги: если happiness < 25:
     escapeChance = (25 − happiness) × 3 %          // при 0 → 75 %
     если security > danger → шанс делится на 2
     если rng < escapeChance → status = escaped, penalty += danger × 30
5. income   = Σ baseIncome(rarity) × happiness / 100   (только оставшиеся жильцы)
   expenses = fed ? totalFeed + totalUpkeep : totalUpkeep
   coins    = max(0, coins + income − expenses − penalty)
6. Транзакция: проверить, что profile.day не изменился (защита от двойного нажатия
   и второй вкладки), обновить жильцов, вольеры (у сбежавших освобождается место),
   профиль (coins, day + 1, stats), записать JournalEntry.
7. Показать окно «Отчёт дня 7»: доход, расходы, события, изменения счастья.
```

Офлайн кнопка «Прожить день» недоступна: подсказка «Нужен интернет, чтобы сохранить день».

### 3.5 Экономика — сводка констант (`src/domain/constants.js`)

| Константа | Значение |
|---|---|
| Стартовый бюджет | 1000 |
| Цена заселения / доход | по `rarity` (таблица в 2.1) |
| Корм | `creature.feedCost` (5–60) |
| Содержание вольера | `security × 5` в день |
| Штраф за побег | `danger × 30` |
| Голод | −20 счастья всем |
| Порог побега | счастье < 25 |

---

## 4. API каталога (Vercel Functions)

Базовый URL: `/api`. Данные лежат в `api/_data/creatures.json`, фильтрация происходит **на сервере**.

### `GET /api/creatures`

| Параметр | Пример | Описание |
|---|---|---|
| `q` | `дракон` | поиск по `name`, `nameOriginal`, `description` (без учёта регистра) |
| `mythology` | `kazakh,japanese` | фильтр, можно несколько через запятую |
| `habitat` | `steppe` | фильтр (совпадение с любым из `habitats`) |
| `diet` | `carnivore` | фильтр |
| `size` | `small,medium` | фильтр |
| `rarity` | `legendary` | фильтр |
| `activity` | `nocturnal` | фильтр |
| `dangerMin`, `dangerMax` | `3`, `5` | фильтр-диапазон |
| `sort` | `name` \| `danger` \| `rarity` \| `size` \| `feedCost` | сортировка |
| `order` | `asc` \| `desc` | |
| `page` | `1` | ≥ 1 |
| `limit` | `12` | одно из 6, 12, 24, 48 |

Ответ `200`:
```json
{
  "data": [ { "id": 42, "name": "Жезтырнак", "mythology": "kazakh", "type": "spirit",
              "habitats": ["steppe","ruins"], "size": "medium", "danger": 5,
              "rarity": "rare", "image": null } ],
  "meta": { "page": 1, "limit": 12, "total": 37, "totalPages": 4 }
}
```
В списке отдаются только **краткие поля**, полная карточка приходит отдельным запросом.

Ошибки: `400 { "error": "Invalid sort: foo" }` при неверных параметрах. Страница за пределами диапазона возвращает пустой `data`.

### `GET /api/creatures/:id`
`200` — полный объект Creature; `404 { "error": "Creature not found" }`; `400` при нечисловом id.

### `GET /api/meta` (опционально)
Списки значений для фильтров и количество существ в каждом, например `{ mythology: { kazakh: 16, … }, … }`. Используется для подписей вроде «Казахская (16)».

---

## 5. Маршруты и страницы

```
RootLayout (header, навигация, индикатор online/offline, footer)
├── /                       HomePage            (lazy) — герой, «легендарные существа», как это работает
├── /about                  AboutPage           (lazy) — о проекте, источники, лицензии картинок
├── /creatures              CreaturesPage       (lazy) — каталог: поиск, фильтры, сортировка, пагинация
├── /creatures/:id          CreatureDetailsPage (lazy) — 10+ полей, избранное, кнопка «Заселить»
├── AuthLayout (только для гостей; вошедший пользователь уходит на /dashboard)
│   ├── /login              LoginPage
│   └── /signup             SignupPage
├── ProtectedRoute → SanctuaryLayout (подменю: Дашборд · Вольеры · Профиль, бюджет и текущий день)
│   ├── /dashboard          DashboardPage       (lazy)
│   ├── /enclosures         EnclosuresPage      (lazy) — список и создание
│   ├── /enclosures/new     EnclosureFormPage
│   ├── /enclosures/:id     EnclosureDetailsPage — жильцы, счастье, переселение/выпуск
│   ├── /enclosures/:id/edit EnclosureFormPage
│   └── /profile            ProfilePage         (lazy) — аккаунт, избранное, журнал, история жильцов
├── /offline                OfflinePage
└── *                       NotFoundPage
```

- Неавторизованный пользователь на защищённом маршруте попадает на `/login?redirect=/enclosures`, а после входа возвращается обратно.
- Несуществующий id (`/creatures/9999`, `/enclosures/abc`) показывает «Существо не найдено» и ссылку назад, приложение не падает.

---

## 6. Поиск, фильтры, URL

- **Единственный источник правды — URL** (`useSearchParams`). Состояние фильтров отдельно не дублируется.
- Поле поиска хранит локальный текст, а `useDebounce(text, 400)` пишет его в URL как `q` и сбрасывает `page=1`.
- Смена любого фильтра или сортировки тоже сбрасывает `page=1`.
- Запрос строится из **нормализованного ключа** (параметры отсортированы, пустые убраны):
  - если ключ не изменился, запрос не отправляется;
  - в `creaturesService` есть кэш `Map<key, {data, time}>` на 60 секунд: при «назад/вперёд» результат приходит мгновенно и без запроса.
- **Устаревшие ответы:** каждый запрос получает `AbortController`; при новом запросе старый отменяется, плюс проверяется `requestId`, чтобы старый ответ не перезаписал новый.
- Кнопка «Сбросить фильтры» и счётчик «Найдено: 37».
- Состояния: загрузка (скелетоны карточек), ошибка (кнопка «Повторить»), пусто («Ничего не найдено, попробуйте убрать фильтры»).

---

## 7. Авторизация

- **Signup:** имя (2–30 символов), email (regex), пароль (≥ 8 символов, ≥ 1 цифра, ≥ 1 спецсимвол), подтверждение пароля. Ошибки показываются под каждым полем при потере фокуса и при отправке.
- После `createUserWithEmailAndPassword` вызывается `updateProfile(displayName)` и создаётся `users/{uid}` (coins 1000, day 1).
- **Login / Logout**, сессия хранится через `browserLocalPersistence`.
- `onAuthStateChanged` → `authSlice` (`status: 'loading' | 'authenticated' | 'guest'`, `user`, `error`). Пока статус `loading`, вместо приложения показывается сплэш, чтобы не было мигания редиректа.
- Ошибки Firebase переводятся в понятные сообщения: `auth/email-already-in-use` → «Этот email уже зарегистрирован».
- В шапке отображаются имя пользователя, бюджет 🪙 и кнопка «Выйти».

**Firestore Security Rules:**
```
match /users/{uid}/{document=**} {
  allow read, write: if request.auth != null && request.auth.uid == uid;
}
```
Без этого защищённый маршрут в React данные не защищает, а с ним чужой заповедник не прочитать даже через консоль браузера.

---

## 8. Глобальное состояние и хуки

**Redux Toolkit (глобальное):**
- `authSlice`: пользователь, статус, ошибка.
- `sanctuarySlice`: профиль (coins, day, stats), вольеры, жильцы; thunks `loadSanctuary`, `createEnclosure`, `updateEnclosure`, `deleteEnclosure`, `settleCreature`, `simulateDay`, `releaseResident`, `moveResident`.
- `favoritesSlice`: id избранных, синхронизация гость → пользователь.

**Локальное состояние UI** (`useState` в компонентах): поля форм, открытые модалки, текст поиска до debounce.

**Кастомные хуки:**

| Хук | Тип по заданию | Что делает |
|---|---|---|
| `useDebounce(value, delay)` | debounce | задерживает значение |
| `useFetch(fn, deps)` | data-fetching | `{data, loading, error, refetch}`, AbortController, защита от устаревших ответов |
| `useCreatureQuery()` | — | читает и пишет URL-параметры каталога, отдаёт нормализованный query |
| `useCreatures(query)` / `useCreature(id)` | data-fetching | обёртки над `useFetch` + `creaturesService` |
| `useSanctuary()` | business-logic | профиль, вольеры, жильцы, `settle`, `simulateDay` |
| `useCompatibility(creature, enclosureId)` | business-logic | живой отчёт совместимости в окне заселения (`useMemo`) |
| `useFavorites()` | business-logic | `isFavorite`, `toggle`, `updateNote`; одинаково работает для гостя и пользователя |
| `useOnlineStatus()` | — | `navigator.onLine` + события online/offline |
| `useAuth()` | — | доступ к authSlice и действиям login/signup/logout |

---

## 9. Dashboard

**Статистики (4+), посчитанные из реальных данных пользователя:**
1. Активных жильцов (и сколько вольеров)
2. Среднее счастье в %
3. Баланс и чистый доход за последний день (из журнала)
4. Расходы на корм и содержание в день
5. Сбежало за всё время

**Разбивки (2+):**
1. Жильцы по мифологиям (горизонтальные бары). Клик открывает `/creatures?mythology=kazakh`.
2. Жильцы по вольерам с заполненностью площади. Клик открывает `/enclosures/:id`.
3. Счастье: счастливы (≥ 60) / нормально (25–59) / в зоне риска (< 25). Клик фильтрует таблицу жильцов на дашборде.

**Дополнительно:**
- График дохода и расходов за последние 14 дней (из журнала).
- Кнопка «Прожить день».
- Блок «В зоне риска» — список жильцов, которые могут сбежать.

---

## 10. PWA и офлайн

| Что | Как |
|---|---|
| Manifest | name, short_name, иконки 192/512 + maskable, `display: standalone`, theme_color |
| Service Worker | vite-plugin-pwa, `registerType: 'prompt'`. При новой версии показывается тост «Доступно обновление — Обновить» (это **инвалидация кэша приложения**) |
| App shell | precache всех JS/CSS/HTML/иконок |
| `/api/creatures*` | **NetworkFirst** (кэш `api-cache`, 60 записей, 1 день, timeout 3 с). Офлайн открываются уже просмотренные страницы каталога и существ |
| Картинки | **CacheFirst** (кэш `images`, 200 записей, 30 дней) |
| Данные заповедника | Firestore `persistentLocalCache`: вольеры и жильцы читаются офлайн |
| Офлайн-страница | если запрос не удался и в кэше ничего нет → `OfflinePage` «Эта страница ещё не сохранена офлайн» + список того, что доступно |
| Индикатор | бейдж в шапке «Офлайн» / «Снова онлайн» (через `useOnlineStatus`) |
| Ограничения офлайн | «Прожить день», «Заселить», регистрация и вход недоступны, кнопки показывают причину |

**Сценарий для защиты:** установить приложение → открыть пару существ → DevTools → Offline → эти существа открываются, новая страница каталога показывает OfflinePage, вольеры видны → включить сеть → бейдж «Снова онлайн», данные обновляются.

---

## 11. Структура папок

```
MythKeeper/
├── api/                          # Vercel Functions
│   ├── creatures/index.js        # GET /api/creatures
│   ├── creatures/[id].js         # GET /api/creatures/:id
│   ├── meta.js
│   ├── _lib/queryCreatures.js    # фильтры/сортировка/пагинация (чистая функция + тесты)
│   └── _data/creatures.json      # 110+ существ
├── public/                       # иконки, картинки существ (позже)
├── src/
│   ├── app/                      # store.js, router.jsx
│   ├── domain/                   # constants.js, compatibility.js, comfort.js, simulation.js, rng.js
│   ├── services/                 # apiClient, creaturesService, firebase, authService,
│   │                             # enclosuresService, residentsService, sanctuaryService,
│   │                             # favoritesService, journalService, guestStorage
│   ├── features/                 # authSlice, sanctuarySlice, favoritesSlice
│   ├── hooks/
│   ├── components/
│   │   ├── ui/                   # Button, Card, Modal, Toast, Spinner, Skeleton,
│   │   │                         # ErrorState, EmptyState, FormField, Pagination, Badge
│   │   ├── creatures/            # CreatureCard, CreatureAvatar, FilterPanel, SortControl, SearchBar
│   │   ├── enclosures/           # EnclosureForm, EnclosureCard, ResidentRow, HappinessBar
│   │   ├── sanctuary/            # SettleModal, CompatibilityReport, DayReportModal
│   │   └── layout/               # Header, Footer, OnlineBadge, UpdatePrompt
│   ├── layouts/                  # RootLayout, AuthLayout, SanctuaryLayout
│   ├── routes/                   # ProtectedRoute, GuestOnlyRoute
│   ├── pages/                    # по одному файлу на страницу
│   └── styles/
├── tests/                        # unit-тесты domain/ и api/_lib
├── firestore.rules
└── README.md
```

---

## 12. Пользовательский сценарий (демо на защите)

1. Гость открывает каталог, ищет «дракон», фильтрует «японская + легендарный», сортирует по опасности. URL меняется; после F5 и «назад» фильтры остаются.
2. Гость добавляет Кицунэ в избранное (localStorage) и регистрируется. Избранное переносится в аккаунт.
3. Создаёт вольер «Ночная степь» (степь, 400 м², 25 °C, защита 5). Проверка валидации: площадь 10 → ошибка.
4. Открывает Жезтырнака → «Заселить» → выбирает вольер → отчёт совместимости: ✅ биом, ✅ защита, прогноз комфорта 80% → заселяет (−250 монет).
5. Пытается заселить Тулпара в тот же вольер → ❌ «хищник и травоядный несовместимы».
6. Dashboard → «Прожить день» ×3 → отчёты, растёт доход, меняется счастье, клик по разбивке ведёт к записям.
7. Уменьшает температуру вольера до −10 → счастье падает → через пару дней побег → штраф в журнале.
8. Профиль: аккаунт, избранное с заметками, журнал дней, история жильцов. Выход и повторный вход: всё на месте.
9. PWA: установка, офлайн, снова онлайн.

---

## 13. Порядок разработки

| Этап | Что | Результат |
|---|---|---|
| 0 | Vite + Router + структура папок, **сразу деплой на Vercel** | рабочий URL с первого дня |
| 1 | `creatures.json` (110+) + API `/api/creatures`, `/api/creatures/:id` + тесты | работающий каталог по HTTP |
| 2 | Каталог: поиск, фильтры, сортировка, пагинация, URL, детали | пункт «Search & Filtering» |
| 3 | Firebase Auth, Signup/Login, ProtectedRoute, Security Rules | пункт «Authentication» |
| 4 | `domain/` (совместимость, комфорт, симуляция) + unit-тесты | логика готова до UI |
| 5 | Вольеры CRUD | пункт «CRUD» |
| 6 | Заселение + «Прожить день» + журнал | бизнес-операция |
| 7 | Избранное (гость/пользователь) + профиль | персонализация |
| 8 | Dashboard | статистика и разбивки |
| 9 | PWA: manifest, SW, кэш, офлайн-страница, индикатор, prompt обновления | пункт «PWA» |
| 10 | Адаптивность, полировка UI, картинки (Wikimedia / Met / Openverse), README | финал |

---

## 14. Соответствие требованиям задания

| Требование | Где закрыто |
|---|---|
| Публичный HTTPS-деплой | Vercel (фронт + `/api`) |
| Nested routes, layouts, dynamic routes, 404 | раздел 5 |
| Lazy loading ≥ 3 страниц | Home, About, Creatures, CreatureDetails, Dashboard, Enclosures, Profile |
| Разделение pages/components/hooks/services/styles | раздел 11 |
| Нет localStorage в компонентах | только `services/guestStorage.js` |
| Все 10 обязательных страниц | раздел 5 |
| 3+ связанных ресурса | Creature → Resident → Enclosure (+ Journal, Favorites) |
| 100+ items, 7+ полей в деталях | 110+ существ, 15+ полей |
| Серверный поиск, 5+ фильтров, сортировка, пагинация через query | `/api/creatures`: 7 фильтров, 5 полей сортировки |
| List и details раздельно | `/api/creatures` и `/api/creatures/:id` |
| Вторая сущность: полный CRUD, сохраняется после перезагрузки, валидация | Enclosure в Firestore |
| Кастомная бизнес-операция | «Заселить» (проверка совместимости) + «Прожить день» (симуляция) |
| Загрузка / ошибки / пусто / неверный id | разделы 4, 5, 6 |
| Устаревшие ответы не перезаписывают новые | AbortController + requestId |
| Debounce, URL-синхронизация, нет дублей запросов | раздел 6 |
| Firebase Auth, валидация пароля, защищённые маршруты | раздел 7 |
| Данные пользователя не видны другим | Firestore Security Rules |
| Избранное гостя локально → в аккаунт после входа | раздел 2.6 |
| Профиль с аккаунтом и активностью | ProfilePage |
| Глобальное состояние + 3+ хуков | раздел 8 |
| PWA: manifest, SW, кэш, стратегия, офлайн-страница, индикатор | раздел 10 |
| Dashboard: 4+ статистики, 2+ разбивки, переходы | раздел 9 |
| README: описание, запуск, env-переменные, API, фичи | этап 10 |

**Переменные окружения** (`.env`, в README только названия):
`VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`

---

## 15. Картинки (позже, на этапе 10)

Не блокируют разработку: пока картинок нет, `CreatureAvatar` рисует иконку по `type` и цвет по `habitats[0]`.

Источники и правила:
- **Wikimedia Commons, Openverse, The Met Open Access, Smithsonian Open Access, Rawpixel Public Domain** — для самих существ. Брать только PD / CC0 / CC BY / CC BY-SA и заполнять `imageCredit` и `imageLicense`.
- **Unsplash / Pexels** — только для фонов вольеров по биомам.
- **AI-генерация** — только если разрешено правилами университета; промпты сохранять.
- Формат WebP, ширина около 600 px, 30–60 КБ. На странице About — раздел «Источники изображений».
