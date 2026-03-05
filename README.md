# Quorvexa Monorepo

## Run Backend
- `cd server`
- `npm install`
- Copy `.env.example` to `.env` and update secrets
- Ensure Redis is running on `REDIS_URL` (default `redis://127.0.0.1:6379`)
- `npm run dev`
- Optional cloud upload:
- Set `UPLOAD_PROVIDER=cloudinary` and fill `CLOUDINARY_*` env vars

## Run Frontend
- `cd client`
- `npm install`
- Optional `.env`:
- `VITE_API_URL=http://localhost:5000/api`
- `VITE_SOCKET_URL=http://localhost:5000`
- `npm run dev`
- App URL: `http://localhost:2004`

## Auth and Realtime Flow
- Open `/login`
- Create account (signup) or login
- Access token is stored in `localStorage`
- Refresh token rotates on every `/api/auth/refresh` call via httpOnly cookie
- Chats and messages load via API
- Presence/typing/new-message/status updates stream via Socket.IO
- Socket.IO Redis adapter is enabled when Redis is reachable
- Group member add/remove/role changes broadcast in realtime
- Password change revokes all refresh sessions (`/api/auth/change-password`)

## Security
- Rotate Atlas DB password if it was shared publicly.
- Keep `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` long/random.



---
Copyright (c) 2026 Singh Rajdiwakar

This project cannot be copied, redistributed or used commercially without permission.
