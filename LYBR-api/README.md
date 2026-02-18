# Lybr API Quickstart

_Documentation refresh: 2026-02-18_

## Recent Pushes (2026-02-18)
- `bb348f8` — primarily mobile Discover/Map UX changes; includes related service-touch commits in monorepo history.
- `07f17ed` — authentication state/error-handling improvement in mobile client.
- API quickstart flow below remains valid for local backend setup and smoke testing.

Lightweight notes to install, seed, and hit the core endpoints.

## 1. Setup
- `npm install`
- copy `.env.example` to `.env`
- point `DATABASE_URL` at your Postgres instance (Docker compose example below)
- run first migration when ready: `npm run prisma:migrate`
- regenerate Prisma client after schema edits: `npm run prisma:generate`

## 2. Run the API
- start dev mode: `npm run start:dev`
- default port: `PORT` (falls back to `3000`)
- built-in CORS allows `http://localhost:5173` and `http://localhost:3000` out of the box

## 3. Postman Smoke Flow (base URL `http://localhost:3000`)
1. **POST** `/auth/register`
   ```json
   {
     "name": "Host User",
     "email": "host@example.com",
     "password": "Passw0rd!",
     "role": "host"
   }
   ```
2. **POST** `/auth/login`
   ```json
   {
     "email": "host@example.com",
     "password": "Passw0rd!"
   }
   ```
   Grab the `accessToken` for the next calls.
3. **GET** `/auth/me`
   - Header: `Authorization: Bearer <token>`
4. **POST** `/studios`
   - Header: `Authorization: Bearer <token>`
   ```json
   {
     "name": "Loft 55",
     "description": "Sunlit studio for host sessions",
     "priceHour": 45,
     "images": [
       "https://picsum.photos/seed/loft55/800/600"
     ]
   }
   ```
5. **GET** `/studios`
   - Lists studios with host metadata.

## 4. Prisma Studio
- inspect data quickly with `npm run prisma:studio`

### Docker Compose Postgres Example
```
version: "3.9"
services:
  postgres:
    image: postgres:16
    environment:
      POSTGRES_USER: lybr
      POSTGRES_PASSWORD: lybr
      POSTGRES_DB: lybrdev
    ports: ["5432:5432"]
```

That should be enough to recreate the auth + studio workflow after a clean install.
