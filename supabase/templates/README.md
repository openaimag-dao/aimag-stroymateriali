# Письма входа на русском

Сейчас письмо со ссылкой для входа уходит из Supabase стандартным шаблоном на английском.
Здесь русские шаблоны в стиле сайта.

| Файл | Письмо Supabase | Тема |
|---|---|---|
| `magic_link.html` | Magic Link | Вход на сайт AIMAG Стройматериалы |
| `confirmation.html` | Confirm signup | Подтвердите email для AIMAG Стройматериалы |
| `email_change.html` | Change Email Address | Подтвердите новый email |

## Как включить

**Облачная Supabase:** Authentication → Emails → Templates: вставить тему и HTML для каждого письма.
Чтобы письма шли с домена сайта, а не с адреса Supabase, там же в SMTP Settings указать SMTP Resend
(smtp.resend.com, порт 465, пользователь `resend`, пароль — ключ Resend) и отправителя на подтверждённом домене.

**Своя Supabase на сервере** (deploy/README.md): в `/opt/supabase/docker/.env` или в сервисе `auth`
docker-compose задать

```
GOTRUE_MAILER_SUBJECTS_MAGIC_LINK=Вход на сайт AIMAG Стройматериалы
GOTRUE_MAILER_SUBJECTS_CONFIRMATION=Подтвердите email для AIMAG Стройматериалы
GOTRUE_MAILER_SUBJECTS_EMAIL_CHANGE=Подтвердите новый email
GOTRUE_MAILER_TEMPLATES_MAGIC_LINK=https://aimag-stroy.kz/email/magic_link.html
GOTRUE_MAILER_TEMPLATES_CONFIRMATION=https://aimag-stroy.kz/email/confirmation.html
GOTRUE_MAILER_TEMPLATES_EMAIL_CHANGE=https://aimag-stroy.kz/email/email_change.html
```

Шаблоны по этим адресам может отдавать Caddy из этой папки или сам сайт.
