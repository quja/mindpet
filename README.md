# MindPet — PWA (local-first) MVP

Коротко: PWA-приложение для отслеживания настроения, ведения дневника, PHQ-9/GAD-7 тестов, pet-игрофикации. Local-first, офлайн-дружелюбный. Опционально — зашифрованный backup в Supabase через серверный route.

## Быстрый старт (локально)
1. Скопировать `.env.local.example` в `.env.local` и заполнить секреты локально.
2. `npm install`
3. `npm run dev` — открыть http://localhost:3000

## Скрипты
- `dev` — запуск в режиме разработки
- `build` — собрать продакшн
- `start` — запустить продакшн
- `test` — запустить unit-тесты (vitest)

## Архитектура (важные файлы)
- `app/` — Next.js (app-router)
- `components/` — UI компоненты
- `lib/` — localforage, crypto, supabase clients
- `pages/api/` — server routes: `/api/backup`, `/api/ai`, `/api/health`
- `utils/` — scoring PHQ/GAD, экспорты
- `tests/` — unit tests

## Безопасность
- `SUPABASE_SERVICE_ROLE_KEY` — хранить **только** на сервере (Vercel secrets или .env.local на сервере). Никогда не в клиентском коде.
- Бэкапы зашифровываются на клиенте (PBKDF2 + AES-GCM) перед upload.
- Приложение — **не диагностический** инструмент. Добавьте ToS/Privacy перед публичным релизом.

## Acceptance MVP
- Создать питомца → добавить заметку → пройти тест → сгенерировать summary (offline stub) → скачать PDF/PNG
- Экспорт `.mindpet` (зашифрованный) скачивается и может быть загружен на `/api/backup`.
- PHQ/GAD scoring покрыт тестами.

## Геймификация (MVP-ready)
1. Daily Boss (совместный прогресс / cosmetic drop)
2. Pet XP за действия
3. Lootbox cosmetic drops (random)
4. Streaks (1/7-day badges)
5. Gangs (локальные room-codes для совместного урона боссу)
6. Shareable PNG snapshot (html2canvas)
