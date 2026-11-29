# Student Skill Exchange

Peer-to-peer campus skill exchange platform. Students teach skills they know and learn skills they want without payment. Hosted locally on a laptop acting as a mini server over Wi-Fi/LAN so multiple devices share one backend and SQLite database.

## Stack
- Frontend: React 19, React Router 7, Vite 8
- Backend: Node.js, Express, Socket.IO
- Database: SQLite (local file, WAL mode)
- Auth: HTTP-only cookie sessions

## Setup
```
npm install
```

## Run (dev)
```
npm run dev
```
Vite on 5173, API on 3000.

## Run (production)
```
npm run build
npm run start
```
Serves frontend + API on configured PORT (default 3000).

## LAN access
```
npm run network-info
```
Open http://<laptop-LAN-IP>:3000 (prod) or :5173 (dev) from devices on same Wi-Fi. Server binds 0.0.0.0.

## Default account
- Email: ganesh@demo.edu
- Password: demo123

## Database
- File: server/data/skill-exchange.db
- Backup: npm run backup

## Stop
Ctrl+C (graceful shutdown).
