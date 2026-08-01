# Todo Tracker

Mobile-first todo app with multi-user admin, recurring tasks, and separate accounts per user.

## Stack

- **Frontend:** React 18 + Vite + Tailwind (`/todos/`)
- **Backend:** Plain PHP API (`/api/todos/`)
- **Database:** MySQL 8

## Local setup

```bash
# Option A: Docker MySQL only
docker compose up -d
# DB: localhost:3307, user todo / todo, database todo_tracker

# Option B: local MySQL
mysql -u root -p -e "CREATE DATABASE todo_tracker"
bash setup-db.sh todo_tracker

# Backend
cp backend/.env.example backend/.env
# DB_PORT=3307 if using Docker
cd backend && php -S localhost:8000

# Frontend
cd frontend && npm install && npm run dev
```

Open http://localhost:5173/todos/

## Features

### Core (Phase 1)

- Today / Inbox / Upcoming / Lists views
- Quick add with due date, priority, list, recurrence
- Complete, reopen, reschedule (tomorrow)
- Admin user management (invite-only)
- Recurring tasks (daily / weekly / monthly / yearly)

### Phase 2

- **PWA** — installable app with service worker (`vite-plugin-pwa`)
- **Offline** — IndexedDB cache for lists/tasks; mutation queue syncs on reconnect
- **Task detail sheet** — edit title, notes, due date, priority, list, pin to today
- **Subtasks** — add, toggle, delete from task detail
- **Search** — debounced full-text search (`/search`)
- **Overdue view** — tasks past due date (`/overdue`)

## Deploy (when ready)

```bash
cp deploy.config.example deploy.config
# Edit deploy.config with Hostinger paths + API_PUBLIC_URL
./deploy.sh
mysql ... < database/schema.sql   # first time on server
# Promote first user to admin in DB if needed
```

Planned URLs: `https://joseroblesm.com/todos/` · API at `/api/todos/`

## Roadmap (Phase 3)

- Drag-and-drop reorder
- Notifications / reminders
- Shared lists (optional)
