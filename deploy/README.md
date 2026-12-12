# Свой сервер в Казахстане

Домен `.kz` по правилам KazNIC должен обслуживаться с сервера в Казахстане, а данные покупателей по закону
о персональных данных хранятся в РК. Здесь всё для переезда с Vercel и облачной Supabase (Франкфурт)
на один сервер: сайт в Docker, своя Supabase (официальная сборка) и Caddy с HTTPS.

Расчётный сервер: 2 vCPU, 8 ГБ RAM, 100 ГБ NVMe, Ubuntu 24.04 (например, Hoster.kz Cloud 2-8-100).

## 1. Сервер

```sh
apt update && apt install -y docker.io docker-compose-v2 git
ufw allow 22,80,443/tcp && ufw enable
```

DNS домена: `A aimag-stroy.kz`, `A www.aimag-stroy.kz` и `A api.aimag-stroy.kz` → IP сервера.
Менять DNS только в день переезда.

## 2. Своя Supabase

```sh
git clone --depth 1 https://github.com/supabase/supabase /opt/supabase
cd /opt/supabase/docker && cp .env.example .env
```

В `.env` задать свои `POSTGRES_PASSWORD`, `JWT_SECRET`, `ANON_KEY`, `SERVICE_ROLE_KEY`, `DASHBOARD_PASSWORD`,
`SITE_URL=https://aimag-stroy.kz`, `API_EXTERNAL_URL=https://api.aimag-stroy.kz`,
`ADDITIONAL_REDIRECT_URLS=https://aimag-stroy.kz/auth/callback`, SMTP от Resend для писем входа.
Порты Kong (8000) и Postgres оставить только на 127.0.0.1. Затем `docker compose up -d`.

## 3. Перенос данных из Франкфурта

1. Схема: применить по порядку `supabase/migrations/*.sql` (или `supabase db push --db-url ...`).
2. Данные: `pg_dump --data-only` схем `public` и `auth` из облачного проекта и загрузить в новую базу,
   чтобы сохранились пользователи входа и их компании.
3. Файлы: скачать бакеты хранилища (спецификации, печати и подписи продавцов) и загрузить в новую Supabase.
4. Проверить: число товаров, компаний, КП и счетов совпадает.

## 4. Сайт

```sh
git clone https://github.com/openaimag-dao/aimag-stroymateriali /opt/aimag-stroy
cd /opt/aimag-stroy/deploy && cp .env.example .env   # заполнить ключи
docker compose up -d --build
```

Caddy сам получит сертификаты Let's Encrypt для домена сайта и `api.`.
Новая версия сайта: `git pull && docker compose up -d --build`.

Задача keepalive из `vercel.json` на своём сервере не нужна: своя Supabase не засыпает.

## 5. Резервные копии

`deploy/backup.sh` в cron раз в сутки: дамп базы и архив файлов, хранит 14 дней.
Копии нужно отправлять ещё и в другое место (второй сервер или облачное хранилище).

## 6. Проверка перед переключением DNS

Вход по ссылке на почту, регистрация компании по БИН, корзина, КП и счёт в PDF, загрузка спецификации,
письма покупателю и менеджеру, уведомления в Telegram.
