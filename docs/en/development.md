# Development Guide

## Local Setup

1. Backend:
- Copy env: `cp backend/.env.example backend/.env`
- Install deps: `cd backend && pip install -r requirements.txt`
- Run server: `python manage.py runserver`

2. Frontend:
- Copy env: `cp frontend/.env.example frontend/.env`
- Install deps: `cd frontend && npm install`
- Run app: `npm start`

## Services

- Backend: http://localhost:8000
- Frontend: http://localhost:3000

## Docker

- Start all: `docker-compose up -d`
- Stop all: `docker-compose down`

## Notes

- Keep secrets only in `.env` files.
- Never commit production keys.
- Use pull requests for all changes.
