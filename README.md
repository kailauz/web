# kailauz-web

Лендинг Kailauz на Next.js с формой листа ожидания. Деплоится на Vercel из ветки `main`.

## Состав репозитория

| Путь | Назначение |
|---|---|
| `pages` | Страницы на русском и английском, профиль по ссылке (`/u/ник`), политика, условия, `api/waitlist` и `admin` – страницы команды |
| `components`, `lib`, `styles` | Компоненты, тексты и стили |
| `public` | Изображения, файлы для поисковиков и `.well-known/apple-app-site-association`: какие ссылки открывает приложение на iPhone |
| `scripts/indexnow.mjs` | Уведомление поисковиков о новых страницах |

## Разработка

```bash
yarn install
yarn dev
yarn build
```

Страница профиля берёт имя и архетип у API (`lib/profilePage.js`). Другой адрес API, например локальный, задаёт `KAILAUZ_API_URL`. «Скачать в App Store» до выпуска ведёт в TestFlight: `DOWNLOAD_URL` в `components/ProfilePage.js`.

Админка живёт по адресу `/admin`: экраны в `components/admin`, данные и действия в `lib/admin`. Страницы ходят в API через `pages/api/admin/[...path].js`: сервер сайта держит вход в закрытой cookie 30 дней, браузер токена не видит. Вход по коду из письма, паролей нет. Он же передаёт API подписанный адрес посетителя (подпись ключом `SUPABASE_SERVICE_ROLE_KEY`), чтобы ограничения считали человека, а не сервер. Все разделы показывают данные из API (`lib/admin/shape.js` переводит ответы в слова экранов). Сохраняются «Обращения», «Проверка книг», «Книги», «Жалобы», «Читатели», «Команда» и отмена в «Журнале». API с новыми маршрутами выкладывается раньше сайта. Локально нужен стенд `kailauz-api/scripts/admin-stand.ts` (порт 3190, см. README API), затем `yarn dev`. Эталон экранов – `kailauz-docs/design/site/html/new-admin.html`.

Лист ожидания лежит в Supabase приложения (v2): таблица `waitlist`, функции `waitlist_count` и `consume_rate_limit`. Сайт ходит туда серверным ключом: `SUPABASE_URL` и `SUPABASE_SERVICE_ROLE_KEY` от v2. Переменные окружения задаются в настройках проекта на Vercel. Причины отказа записи видны в логах Vercel по событиям `waitlist.*`.
