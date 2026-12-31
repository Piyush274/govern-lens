# Architecture and technical decisions

```
Browser ──> Next.js (pages, /api/* rewrite) ──> FastAPI ──> PostgreSQL
                                                  │
                                                  └── governance catalogue (code)
```

| Path | Contents |
|---|---|
| `web/src/app` | Pages: sign-in, dashboard, registration, system detail |
| `web/src/components`, `web/src/lib` | Shared UI, typed API client |
| `api/app/routers` | HTTP layer |
| `api/app/services.py` | Assessment rules, free of HTTP |
| `api/app/governance.py` | Recommendation catalogue |
| `api/app/models.py`, `api/alembic` | Schema and migrations |

## Data model

`users` 1—n `ai_systems` 1—n `risks` 1—n `risk_actions`; `ai_systems` 1—n `activity_log`. `login_failures` backs the sign-in limit. Allowed levels, categories and statuses are also enforced by database check constraints.

## Key decisions

- **Next.js and FastAPI.** Typed request validation and generated API docs on the server; a clear contract between the two parts.
- **Same-origin proxy.** The browser calls `/api/*` on the web app, so the cookie is first-party and CORS is not needed.
- **PostgreSQL.** The data is relational, and cascades keep it consistent.
- **Rules, not a language model.** Recommendations are repeatable, explainable and reviewable in version control, and no assessment data leaves the system.
- **Derived values are computed, not stored.** Overall level and coverage come from the risks, so they cannot drift.
- **Own small UI components.** Native form elements with Tailwind give keyboard and screen-reader support without a component library.

## Security

- Argon2 password hashes; an 8-hour signed token in an HttpOnly, SameSite=Lax cookie.
- Ownership is checked in the query; another user's record returns 404.
- Unknown fields, out-of-range lengths and invalid values are rejected.
- Writes from an unlisted `Origin` are refused. Security headers are set on both apps.
- Five failed sign-ins lock an email for 15 minutes.

## Known limits

- Logout clears the cookie, but a copied token stays valid until it expires. A production version would keep revocable sessions.
- The sign-in lock is per email, so someone could lock another person out for 15 minutes. Registration is not rate limited.
- Registration reveals whether an email is already used, and there is no email verification or password reset.
- One role only. Real governance needs separate assessor and approver roles.
- The activity log is deleted with its system, so it is not a tamper-proof audit trail.
- The Content Security Policy does not yet restrict scripts.
