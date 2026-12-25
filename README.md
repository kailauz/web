# kailauz-web

Лендинг Kailauz на Next.js с формой листа ожидания. Деплоится на Vercel из ветки `main`.

## Состав репозитория

| Путь | Назначение |
|---|---|
| `pages` | Страницы на русском и английском, профиль по ссылке (`/u/ник`), политика, условия и `api/waitlist` |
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

Лист ожидания лежит в Supabase приложения (v2): таблица `waitlist`, функции `waitlist_count` и `consume_rate_limit`. Сайт ходит туда серверным ключом: `SUPABASE_URL` и `SUPABASE_SERVICE_ROLE_KEY` от v2. Переменные окружения задаются в настройках проекта на Vercel. Причины отказа записи видны в логах Vercel по событиям `waitlist.*`.
