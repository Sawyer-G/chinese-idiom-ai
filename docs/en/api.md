# API Documentation (English)

Base URL: `http://localhost:8000/api`

## Auth

- `POST /api/auth/login`
- `POST /api/auth/register`
- `POST /api/auth/verification-code`
- `POST /api/auth/reset-password`

## Idioms

- `GET /api/idioms/daily`
- `GET /api/idioms/{word}`
- `GET /api/idioms/{word}/related`
- `GET /api/idioms/{word}/categories`
- `GET /api/idioms/search?q=...`

## Subscription

- `GET /api/subscriptions/current`
- `GET /api/subscriptions/history`
- `POST /api/subscriptions`
- `POST /api/subscriptions/cancel`

## Chat

- `POST /api/chat/messages`

For full Chinese API details, see `docs/zh-CN/api.md`.
