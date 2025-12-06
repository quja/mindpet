# Security Notes

- SUPABASE_SERVICE_ROLE_KEY — хранить только в серверном окружении (Vercel secrets / .env on server).
- Не логировать PII. Если отправляете записи на сервер — делайте это анонимизированно и opt-in.
- Бэкапы всегда шифруются на клиенте перед загрузкой.
- Добавьте ToS/Privacy Policy до продвижения.
