# Запуск tezzPrava на хостинге (Render + MongoDB Atlas)

Что получится:

| Часть | Где | Тариф | Адрес |
|---|---|---|---|
| Сайт (React) | Render, Static Site | бесплатно | `https://tezzprava.onrender.com` |
| API (Node.js) | Render, Web Service | бесплатно (Free) | `https://tezzprava-api.onrender.com` |
| База данных | MongoDB Atlas | бесплатно (M0, 512 МБ) | — |

Оба сервиса Render описаны в файле `render.yaml`, поэтому создаются за один шаг.
После этого каждый push в ветку `main` на GitHub обновляет сайт автоматически.

---

## 1. База данных — MongoDB Atlas

1. Зарегистрируйтесь на https://www.mongodb.com/cloud/atlas/register (можно через Google).
2. **Create a cluster** → тариф **M0 (Free)** → провайдер **AWS** → регион **Frankfurt (eu-central-1)**
   (тот же регион, что у API — так быстрее) → **Create**.
3. **Database Access** → **Add New Database User**:
   - способ — Password; имя, например, `tezzprava`;
   - **Autogenerate Secure Password** → скопируйте пароль и сохраните у себя;
   - права — *Read and write to any database* → **Add User**.
4. **Network Access** → **Add IP Address** → **Allow access from anywhere** (`0.0.0.0/0`) → **Confirm**.
   У бесплатного Render нет постоянного IP-адреса, поэтому без этого API не подключится.
   Защиту обеспечивают имя пользователя и длинный пароль.
5. **Database** → **Connect** → **Drivers** → скопируйте строку подключения вида
   `mongodb+srv://tezzprava:<db_password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`
6. Подставьте пароль вместо `<db_password>` и имя базы `tezzprava` после `.net/`:
   ```
   mongodb+srv://tezzprava:ВАШ_ПАРОЛЬ@cluster0.xxxxx.mongodb.net/tezzprava?retryWrites=true&w=majority&appName=Cluster0
   ```
   Это значение `MONGO_URI`. Никому его не отправляйте — оно вводится только в Render.

## 2. Сайт и API — Render

1. Зарегистрируйтесь на https://render.com через **GitHub** (аккаунт, где лежит репозиторий).
2. **New** → **Blueprint** → разрешите Render доступ к репозиторию **theory-exam-mvp** → выберите его.
3. Render прочитает `render.yaml` и попросит заполнить значения:

   | Переменная | Сервис | Что вписать |
   |---|---|---|
   | `MONGO_URI` | tezzprava-api | строка подключения из шага 1.6 |
   | `CLIENT_URL` | tezzprava-api | `https://tezzprava.onrender.com` |
   | `ADMIN_EMAIL` | tezzprava-api | ваша почта для входа администратора |
   | `ADMIN_PASSWORD` | tezzprava-api | пароль администратора, минимум 8 символов |
   | `VITE_API_URL` | tezzprava | `https://tezzprava-api.onrender.com/api` |

   `JWT_SECRET` Render сгенерирует сам.
4. **Apply** — Render соберёт и запустит оба сервиса (5–10 минут).
5. Если имя `tezzprava` или `tezzprava-api` уже занято, Render добавит к адресу суффикс.
   Тогда откройте настоящие адреса сервисов и поправьте:
   - у **tezzprava-api** → Environment → `CLIENT_URL` = адрес сайта;
   - у **tezzprava** → Environment → `VITE_API_URL` = адрес API + `/api`,
     затем **Manual Deploy** → *Deploy latest commit* (сайт собирается с этим адресом).

## 3. Проверка

1. Откройте `https://tezzprava-api.onrender.com/api/health` — должно быть `{"success":true,...}`.
2. Откройте `https://tezzprava.onrender.com` и войдите с `ADMIN_EMAIL` / `ADMIN_PASSWORD`.
   Администратор создаётся при первом запуске API; пароль из переменной используется только один раз —
   дальше меняйте его через «Parolni unutdingizmi?» (когда настроена почта).
3. Зайдите в `/admin`, создайте темы и вопросы, опубликуйте их.

## 4. Свой домен

На примере `tezzprava.uz` (подставьте свой):

1. Render → сервис **tezzprava** (сайт) → **Settings** → **Custom Domains** →
   добавьте `tezzprava.uz` и `www.tezzprava.uz`.
2. Render → сервис **tezzprava-api** → **Settings** → **Custom Domains** → добавьте `api.tezzprava.uz`.
3. Render покажет DNS-записи (A-запись для корня домена и CNAME для `www` и `api`).
   Добавьте их в панели регистратора домена. Обновление DNS занимает от минут до нескольких часов;
   HTTPS-сертификаты Render выпустит сам.
4. Когда домены станут зелёными (Verified), поменяйте переменные:
   - **tezzprava-api** → `CLIENT_URL` = `https://tezzprava.uz,https://www.tezzprava.uz,https://tezzprava.onrender.com`
   - **tezzprava** → `VITE_API_URL` = `https://api.tezzprava.uz/api` → **Manual Deploy**.

## 5. Вход через Telegram

Кнопка «Telegram orqali kirish» появляется на страницах входа и регистрации,
как только в Render заданы две переменные. До этого её просто нет.

1. В Telegram откройте **@BotFather** и создайте бота (`/newbot`), например
   «tezzPrava» с именем `tezzprava_bot`. Имя и аватар бота пользователь увидит
   при входе, так что лучше как у сайта.
2. В мини-приложении @BotFather выберите бота → **Login Widget**. Там будут
   **Client ID** (число) и **Client Secret**.
3. Там же в **Allowed URLs** добавьте:
   - `https://tezzprava.uz`
   - `https://tezzprava.uz/auth/telegram`
   - (для проверки на старом адресе) `https://tezzprava-wqbc.onrender.com` и
     `https://tezzprava-wqbc.onrender.com/auth/telegram`
4. Render → сервис **tezzprava-api-…** → **Environment** → добавьте
   `TELEGRAM_CLIENT_ID` и `TELEGRAM_CLIENT_SECRET` → **Save, rebuild, and deploy**.
   Секрет вводите только в Render, никуда больше его не пересылайте.

Аккаунт, созданный через Telegram, не имеет почты и пароля — входить в него
можно только через Telegram. Аккаунт с почтой и аккаунт через Telegram — это
два разных аккаунта.

### Мини-приложение в боте

Тот же сайт открывается прямо в Telegram, и пользователь входит без логина и
пароля — Telegram подтверждает, кто он. Нужен только `TELEGRAM_CLIENT_ID`
(он уже задан для входа через Telegram); токен бота не обязателен.

1. В мини-приложении @BotFather выберите бота → **Mini App** → включите
   основное мини-приложение (Main App) и укажите адрес `https://tezzprava.uz/tg`.
2. Там же (или командой `/setmenubutton`) задайте **кнопку меню** с тем же
   адресом и подписью, например «Ochish».
3. Прямая ссылка на приложение: `https://t.me/<имя_бота>?startapp`. Если после
   `startapp=` поставить реферальный код (`?startapp=ABC123`), он применится к
   новому пользователю, как ссылка «Do'stingizni taklif qiling».

Аккаунт один и тот же: человек, вошедший через кнопку Telegram на сайте и через
мини-приложение, попадает в один аккаунт.

### Бот: ответ на /start и напоминания

С токеном бота он начинает работать сам: отвечает на /start приветствием с
кнопкой «🚦 Ochish», понимает /stop (выключить напоминания) и раз в день
присылает «🔥 Seriyangiz N kun…» тем, кто вчера решал тест, а сегодня ещё нет.

1. @BotFather → бот → **API Token** → скопируйте токен.
2. Render → **tezzprava-api-…** → **Environment** → `TELEGRAM_BOT_TOKEN` →
   **Save, rebuild, and deploy**. Токен — как пароль: только в Render.
3. При запуске сервер сам регистрирует webhook, команды и кнопку меню
   (в журнале появится «🤖 Telegram bot @… is set up»).

Время напоминания — `REMINDER_HOUR` (по Ташкенту, по умолчанию 19).
На бесплатном Render сервер засыпает, когда никого нет: напоминание уйдёт,
когда сервер проснётся после 19:00. Чтобы оно приходило точно вовремя —
платный тариф (сервер не спит) или внешний планировщик: задайте `CRON_SECRET`
и вызывайте `POST https://<api>/api/telegram/jobs/run` с заголовком
`X-Cron-Secret: <значение>` (например, через cron-job.org). Повторные вызовы
в тот же день ничего не делают.

## Картинки и видео — Cloudflare R2

Без этого загруженные через админку файлы лежат на диске сервера и **пропадают
при каждом перезапуске Render**. С R2 они хранятся в Cloudflare, а отдаёт их
Cloudflare (трафик к пользователям бесплатный, 10 ГБ хранения бесплатно).

1. https://dash.cloudflare.com → зарегистрируйтесь → слева **R2 Object Storage**.
   При первом входе Cloudflare может попросить привязать карту — это проверка,
   бесплатный объём остаётся.
2. **Create bucket** → имя `tezzprava-media` → создать.
3. Бакет → **Settings** → **Public Development URL** → **Allow**. Скопируйте адрес
   вида `https://pub-….r2.dev` — это `MEDIA_PUBLIC_URL`.
4. R2 → **Manage API tokens** (API Tokens) → **Create API token** → права
   **Object Read & Write**, только для бакета `tezzprava-media` → создать.
   Покажут **Access Key ID** и **Secret Access Key** (секрет показывают один раз).
   **Account ID** — на странице R2 справа.
5. Render → **tezzprava-api-…** → **Environment** → добавьте
   `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`,
   `R2_BUCKET=tezzprava-media`, `MEDIA_PUBLIC_URL=https://pub-….r2.dev`
   → **Save, rebuild, and deploy**.

Адрес `r2.dev` Cloudflare даёт для разработки: у него ограничение по частоте
запросов. Для подготовки контента его хватает; перед запуском видео переедут на
Bunny, а для картинок можно подключить свой домен (например `media.tezzprava.uz`,
нужен перенос DNS домена в Cloudflare) — тогда достаточно поменять
`MEDIA_PUBLIC_URL`, старые ссылки продолжат работать.

## 6. Ограничения бесплатного тарифа

- **API засыпает** после 15 минут без запросов; первое открытие после этого — около минуты.
- **Загруженные файлы не сохраняются**: картинки и видео, загруженные в админке, пропадают
  при каждом перезапуске и засыпании API. Пока на бесплатном тарифе — добавляйте к вопросам
  видео ссылкой на YouTube, а картинки не загружайте. Решения: тариф Starter + диск в Render
  или хранение файлов в Cloudinary (нужна небольшая доработка кода).
- **Онлайн-оплата выключена**: без ключей Payme/Click на странице тарифов показывается
  «Onlayn to'lov tez orada ishga tushadi».

## 7. Когда появятся договоры с Payme / Click

1. **tezzprava-api** → Settings → **Instance Type** → **Starter** (API перестанет засыпать —
   иначе Payme и Click не дождутся ответа и платёж оборвётся).
2. Environment → добавьте ключи:
   - Payme: `PAYME_ID`, `PAYME_KEY`, `PAYME_ENV=production`
   - Click: `CLICK_SERVICE_ID`, `CLICK_MERCHANT_ID`, `CLICK_SECRET_KEY`
3. В кабинетах Payme и Click укажите адреса для уведомлений:
   - Payme: `https://api.ВАШ-ДОМЕН/api/payment/payme/webhook`
   - Click (Prepare и Complete): `https://api.ВАШ-ДОМЕН/api/payment/click/webhook`
4. Кнопки оплаты появятся на сайте сами — только для тех систем, у которых заданы все ключи.
   Сначала проверьте оплату в тестовом режиме (песочница Payme, тестовый сервис Click).
