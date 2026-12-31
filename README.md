# GovernLens

A small AI governance application: register an AI system, assess its risks, and track how each one is addressed. The demo case is an AI recruitment screening tool.

**Live demo:** https://govern-lens.vercel.app. Click **Log in with demo account** (no password), or create your own. [How it works](https://govern-lens.vercel.app/flowchart) shows the workflow.

![Dashboard](docs/screenshots/2-dashboard.png)

## Features

- Sign-in with protected pages and API routes; each user sees only their own records.
- AI system registry: name, purpose, industry, intended users.
- Risk assessment for bias, data privacy, transparency and security, rated Low, Medium or High.
- Mitigation, human oversight and review actions for every risk, ticked off as they are done.
- Dashboard with counts, items needing attention, coverage per system and assessment status.
- Sign-off that needs all four categories and sets the next review date; an activity log per system.

## Run locally

Needs Python 3.13 or newer, Node.js 24 and Docker (or any PostgreSQL server). Commands are PowerShell.

**1. Database**

```powershell
docker compose up -d
```

**2. API** (http://localhost:8000, interactive docs at `/docs`)

```powershell
cd api
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements-dev.txt
Copy-Item .env.example .env
```

Put a secret in `JWT_SECRET` inside `.env`. This prints one:

```powershell
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

```powershell
alembic upgrade head
python -m app.seed
uvicorn app.main:app --port 8000
```

**3. Web** (http://localhost:3100), in a second terminal

```powershell
cd web
npm ci
Copy-Item .env.example .env.local
npm run dev -- --port 3100
```

Sign in with the demo account from `api/.env.example`, or create your own.

On macOS or Linux, activate with `source .venv/bin/activate` and copy files with `cp`.

## Test

```powershell
cd api; pytest
```

Tests use SQLite by default. Set `TEST_DATABASE_URL` to run them on PostgreSQL, as CI does. The tests drop and recreate all tables, so never point it at a database you want to keep.

```powershell
cd web; npm run lint; npm run build
```

## Deploy (Vercel and Neon)

1. Create two Vercel projects from this repository, with root directories `api` and `web`.
2. In the `api` project, add a Neon database from the Storage tab. It sets `DATABASE_URL`.
3. In the `api` project, set `JWT_SECRET`, `COOKIE_SECURE=true` and `ALLOWED_ORIGINS` (the web app's URL), and the build command `python -m app.release`. This runs the migrations on each build.
4. For demo data, also set `SEED_EMAIL` and `SEED_PASSWORD` in the `api` project. Choose your own password. Add `DEMO_LOGIN=true` to show a one-click demo sign-in. Anyone who opens the site can then use and edit that shared account, so keep real data out of it.
5. In the `web` project, set `API_URL` to the API's URL. It is read at build time, so redeploy if it changes.

## Screenshots

| | |
|---|---|
| ![Sign in](docs/screenshots/1-sign-in.png) Sign in | ![Register](docs/screenshots/3-register-system.png) Register a system |
| ![Assessment](docs/screenshots/4-risk-assessment.png) Risk assessment | ![Record](docs/screenshots/5-record-risk.png) Record a risk |
| ![Plan](docs/screenshots/6-action-plan.png) Action plan | ![Mobile](docs/screenshots/7-mobile-dashboard.png) Mobile |

## More

- [Architecture and technical decisions](docs/architecture.md)
- [How this supports responsible AI governance](docs/responsible-ai.md)
