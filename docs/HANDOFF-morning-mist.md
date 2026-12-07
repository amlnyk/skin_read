# Передача роботи: дизайн «Ранковий туман» у коді

Стан на 2026-11-30, 23:40 (Київ). Гілка `feature/morning-mist` (від `feature/tz-changes`),
PR #8 → `feature/tz-changes`. Цей файл — усе, що треба, щоб продовжити з іншого акаунта.

## 1. Звідки брати вимоги

| Що | Де |
|---|---|
| Правила проєкту (обов'язкові) | `CLAUDE.md`, `docs/architecture/STACK.md`, `ARCHITECTURE.md`, `API.md` |
| ТЗ на перенесення дизайну | https://claude.ai/artifact/AREzsRjrmwqheZeYieKEfb |
| Дизайн-специфікація | https://claude.ai/artifact/MSNLc9JjFnCaM1tNHTmUB6 |
| Макети | Figma `YpJnyrz8tkao9DCKOdPLqM`, сторінка «Екрани · Ранковий туман» (node 63-2900). Секції: 63:1210 знайомство/тест/результат, 63:1658 щоденник, 63:2298 сканер, 63:2770 профіль/налаштування/стани |
| Дизайн-система в коді | `docs/design/DESIGN_SYSTEM.md`, сторінка `/design` |
| Рішення | `docs/architecture/decisions.md`, розділ «2026-11-30. Дизайн «Ранковий туман»» |

Авторка: Анна Мельник. Відповідати українською, у чоловічому роді, коротко й просто, з плюсами та
мінусами рішень; наприкінці кожної відповіді нагадувати: «перед запуском поставити
`VITE_FRESH_START=false` у Vercel» і давати актуальні посилання. Технічні рішення авторка доручила
розробнику; дизайн-рішення — питати в неї. Рішення «не етапами, а все одразу, один результат для
подальших правок» (2026-11-30).

## 2. Що вже зроблено (усе в цій гілці)

**Фундамент (коміт 08cb13e):** палітра з 5 кольорів (папір, чорнило, евкаліпт, абрикос, лаванда),
шрифти Sofia Sans Extra Condensed / Dela Gothic One / Wix Madefor Text (woff2 + OFL у
`src/styles/fonts/`), без Fixel і Geologica; іконки `Icon` (19), патерни `Pattern` (шахівниця,
хвилі, вир), лого SKIN [READ], іконки PWA, сторінка `/design`, тест контрасту.

**Компоненти `src/ui`** (нові або перероблені): Button (primary/secondary/accent/text + іконка),
IconButton, BackButton, Header, Card + SectionBar (смуга «✕ Назва ✕»), Tag, StatusStamp (печатка
статусу), Chip/Option (варіант відповіді з номером), Pill (круглі чипи), Segmented (Ранок | Вечір),
StepRow (рядок кроку), Toggle, ProgressBar (сегменти), WeekStrip, ActionCard (великі картки-кнопки),
Sheet (нижня шторка з фокус-пасткою), Modal (діалог по центру), StateView / EmptyState /
LoadingState, ListRow, Field/TextInput/Select, DoctorBanner, MedicalDisclaimer, Background
(plain / waves / swirl). Старі назви токенів (purple, blobs, glass, shadows) видалено з усього коду.

**Екрани і маршрути:**

| Figma | Маршрут | Файл |
|---|---|---|
| 00 Заставка | — | `src/app/components/Splash.tsx` |
| 01 Привітання (один екран) | `/onboarding` | `features/onboarding/pages/OnboardingPage.tsx` |
| 02 Вхід + «Продовжити як гість» | `/login` | `features/onboarding/pages/LoginPage.tsx` |
| 03–04 Тест, 06 Аналіз | `/test` | `features/test/...` |
| 07 Результат (+ see_doctor) | `/test/result` | `features/profile/pages/ResultPage.tsx` |
| 07c Детальніше про шкіру | всередині результату і `/profile/skin` | `components/SkinDetails.tsx`, `pages/ProfileSkinPage.tsx` |
| 08 «Є засоби?» | `/care` | `features/routine/pages/CarePage.tsx` |
| 09 Сьогодні + 13 шторка кроку | `/` | `features/journal/pages/TodayPage.tsx`, `components/StepSheet.tsx` |
| 12 Моя рутина | `/routine` | `features/routine/pages/RoutineEditorPage.tsx` |
| 10 Календар | `/calendar` (старий `/journal` → сюди) | `features/journal/pages/CalendarPage.tsx` |
| 11 День | `/day/:date` | `features/journal/pages/DayPage.tsx` |
| 14–22 Сканер | `/scan/...` | `features/scan/...` (згода 15 тепер повний екран) |
| 23 Профіль | `/profile` | `features/profile/pages/ProfilePage.tsx` |
| 24 Налаштування, 24b «Видалити все?» | `/profile/settings` | `features/settings/pages/SettingsPage.tsx`, `hooks/useDeleteData.ts` |
| 25 Системні стани | у сторінках | `StateView`, `DataCorruptedScreen`, `ErrorBoundary` |

Нижня панель: 3 вкладки (Щоденник, Сканер, Профіль), активна — кольору розділу (`Layout.tsx`).
Фіча `home` видалена (її замінив щоденник). Старі UI щоденника (EntryForm, TrendChart тощо) і
екрана догляду (RoutineTab, StepCard, ShoppingNeeds, ScenarioChoice) видалено; логіка лишилась.

**Логіка (з тестами):** `src/logic/journal/diary.ts` — `pickSlot`, `dayStatus`, `slotProgress`,
`lastDays`, `careDaysInMonth`; `logic/routine/editRoutine.ts` — `setStepFrequency`, `moveStepTo`;
`DIARY_EVENING_FROM_HOUR = 15` у `logic/config.ts`. Схеми даних не змінювались, тому міграція не
потрібна. Щоденник зберігає все одразу (без кнопки «Зберегти»).

## 3. Стан перевірок на момент передачі

- `npm run typecheck` — зелений. `npm run lint` — зелений. Форматування — prettier прогнаний.
- Тести: зелені `src/logic`, `src/app`, `src/ui`, `src/styles`, `onboarding`, `journal`, `design`,
  `about`, `test`, `routine` (крім 1 тесту, виправленого в останню хвилину — перевірити).
- **Ще не перевірені / червоні** (старі тести під старі екрани):
  - `src/features/profile/__tests__/profile.test.tsx` — 14 падінь (тести старих ResultPage/ProfilePage:
    «Сформувати рутину», «Змінити» на профілі, видалення чутливих даних тепер на `/profile/skin`).
  - `src/features/scan/__tests__/*` — не запускались після переробки (заголовки, згода як екран,
    `scan.status.*.title` → печатка `scan.stamp.*`, шторки замість Modal).
  - `src/features/settings/__tests__/settings.test.tsx`, `src/features/products/__tests__/*`,
    `src/test/__tests__/security.test.tsx` (1 падіння: склад із розміткою в Review),
    `src/features/dev/__tests__/*` — не запускались.
- Повний `npm run check` займає ~6 хв у хмарі; запускати частинами:
  `npx vitest run src/features/profile`, `... src/features/scan` тощо.
- Коміт зроблено з `--no-verify`, бо pre-commit хук вимагає `gitleaks`, а його немає в хмарному
  середовищі (рішення 8 у decisions.md). Перевірка на секрети — grep, збігів немає.

## 4. Що робити далі (по порядку)

1. Полагодити червоні тести з п. 3 (переписати під нові екрани, як зроблено в
   `journal.test.tsx` і `routine.test.tsx`). Тести перевіряють id, ролі, структуру, а не тексти.
2. `npm run check` до зеленого; подивитися Vercel preview PR #8 на телефоні, порівняти з Figma.
3. Візуальна вичитка екранів сканера, налаштувань «Мої дані», «Мої засоби» (`/care/products`),
   «Аналіз рутини» (`/care/analysis`), «Про застосунок» — вони переведені на нові токени і
   заголовки, але не перекомпоновані під макет (у Figma їх немає).
4. Документи: оновити `docs/design/DESIGN_SYSTEM.md` (компоненти), `CHANGELOG.md`, README фіч
   (`features/journal/README.md`, `features/routine/README.md` описують старі екрани), додати в
   decisions.md рішення з п. 5.
5. Звіт авторці у форматі CLAUDE.md; на «зливай» — злити PR #8.

## 5. Рішення, ухвалені під час переносу (додати в decisions.md)

- Онбординг — один екран замість трьох; «Продовжити як гість» на екрані входу.
- «Головне зараз» на результаті відкриває 07c як окремий екран (до збереження профілю);
  збережений профіль — `/profile/skin`, там же відповіді тесту з «Змінити» і видалення статі/циклу.
- Посилання «Про застосунок / Конфіденційність / Застереження» переїхали в Налаштування.
- «Є засоби?»: «Так» будує рутину зі сценарієм `partial` без власних категорій і відкриває сканер;
  «Ні» — `none` і щоденник; «Пропустити» — `skipped` (теж будує рутину, щоб щоденник не був порожній).
- Список «Потрібні покупки» прибрано з інтерфейсу (принцип «не стимулюємо покупки»; шлях тепер:
  «Треба обрати» → шторка кроку → сканер). Логіка `buildShoppingNeeds` лишилась.
- Графік симптомів (TrendChart) прибрано з інтерфейсу — його немає в дизайні; логіка лишилась.
- Картка «Як шкіра»: 7 симптомів словника щоденника (у макеті показано 5); позначений симптом
  зберігається з інтенсивністю 2 («помірно»), щоб працювала пропозиція оновити профіль.
  Поля циклу й гоління — лише якщо увімкнені (налаштування або профіль), стать не впливає.
- Нотатка в щоденнику до 280 символів (схема дозволяє 2000; старі записи не обрізаються).
- Порядок кроків: перетягування за ручку (pointer events, без бібліотек) + стрілки ↑/↓ з
  клавіатури, оголошення нового місця для читачів екрана.
- Необов'язкові «+ Сироватка / + Тонік» показуються лише в режимі standard без медичних приміток;
  додає тільки людина.
- Календар: «N днів з доглядом» — кількість днів з хоча б однією позначкою (не оцінка, не серія).
- Помилка поля: рамка абрикосова + текст чорнилом зі знаком ⚠ (абрикосовий текст не проходить контраст).
- Вкладки на `Link` з власним `aria-current` (NavLink перезаписував його).

## 6. Технічні нотатки для середовища

- Мережа: npm працює; Google Fonts і figma.com з shell недоступні. Шрифти вже в репозиторії.
  Скріншоти Figma брати через MCP `get_screenshot` з `enableBase64Response: true`.
- Локальний перегляд: `npm run build && npx vite preview --port 4173`, скріншоти headless:
  `google-chrome --headless=new --no-sandbox --window-size=393,852 --virtual-time-budget=9000 --screenshot=out.png http://localhost:4173/`.
- `features` не імпортують одна одну: тому `features/journal/utils/stepText.ts` дублює дві
  маленькі функції з `features/routine/utils/describe.ts`.
