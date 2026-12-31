# GovernLens: project plan

A small web app to register AI systems, assess their risks, and track how each risk is addressed. The demo case is an AI recruitment screening tool.

## 1. Scope

**Build (required by the brief)**

| Area | What the user can do |
|---|---|
| Sign-in | Register, log in, log out. All app pages and API routes are protected. |
| Registry | Add and list AI systems (name, purpose, industry, intended users). |
| Assessment | Record risks by category (bias, data privacy, transparency, security) with a description and a level (Low, Medium, High). |
| Recommendations | See mitigations for each risk, plus human oversight and review actions, and tick off what is done. |
| Dashboard | See all systems, their risk level and assessment status, a risk summary, and open any system's assessment. |

**Small additions that show governance understanding**

- Next review date, set from the highest open risk level.
- Activity log per system: who changed what, and when.
- Seeded recruitment-tool example, so reviewers see a filled dashboard at once.

**Left out:** roles and teams, password reset, email, file uploads, AI-generated advice, automated model testing.

## 2. Stack

| Layer | Choice | Reason |
|---|---|---|
| Frontend | Next.js (App Router), TypeScript, Tailwind | On the suggested list; native elements keep it accessible without a component library. |
| Backend | FastAPI, Pydantic, SQLAlchemy, Alembic | Typed validation and automatic API docs for reviewers. |
| Database | PostgreSQL | The data is relational: users, systems, risks, actions. |
| Local run | Docker Compose for Postgres | No local Postgres install needed. |
| Hosting | Vercel (web and API), Neon (Postgres) | Free tiers are enough for a demo. |
| Tests and CI | pytest, GitHub Actions | Covers auth, access control, validation and scoring rules. |

The alternative is Next.js alone, with one deployment. It is quicker, but shows less backend and API design, which the brief scores.

## 3. Architecture

```
Browser ──> Next.js (pages, /api/* proxy) ──> FastAPI ──> PostgreSQL
                                                │
                                                └── governance rules (versioned catalogue in code)
```

The proxy keeps the browser on one origin, so the login cookie stays first-party and no CORS setup is needed.

```
GovernLens/
  web/        Next.js app
  api/        app/{routers,models,schemas,services,core}, migrations, tests
  docs/       architecture, responsible-AI note, screenshots
  docker-compose.yml
  README.md
```

## 4. Data model

| Table | Main fields |
|---|---|
| `users` | id, email (unique), password_hash, created_at |
| `ai_systems` | id, owner_id, name, purpose, industry, intended_users, assessment_status, next_review_date |
| `risks` | id, system_id, category, title, description, level, status (open, mitigating, addressed) |
| `risk_actions` | id, risk_id, text, type (mitigation, oversight, review), done |
| `activity_log` | id, system_id, user_id, event, created_at |

## 5. API

| Method and path | Purpose |
|---|---|
| `POST /auth/register`, `/auth/login`, `/auth/logout`; `GET /auth/me` | Authentication |
| `GET, POST /systems`; `GET, PATCH, DELETE /systems/{id}` | Registry |
| `POST /systems/{id}/risks`; `PATCH, DELETE /risks/{id}` | Assessment |
| `PATCH /actions/{id}` | Mark a recommended action done |
| `POST /systems/{id}/complete` | Complete the assessment |
| `GET /dashboard/summary` | Counts by level, category and status |

## 6. Governance rules

Recommendations come from a fixed catalogue, not a language model. The same input gives the same advice, and each item can be traced and reviewed.

- **Per category:** for example, bias gets selection-rate comparison across groups; privacy gets data minimisation and retention limits; transparency gets candidate notice and explanations; security gets access control and prompt-injection testing of CV text.
- **By level:** High adds mandatory human review before any decision and a monthly review. Medium means quarterly review. Low means six-monthly review.
- **Status:** *Not started* (no risks), *In progress*, *Complete* (all four categories assessed and the user confirms). Changing a risk reopens it.
- **Overall level:** the highest level among risks not yet addressed. No average, so one High risk is never hidden. Unassessed systems show "Not assessed", not "Low".

**Frameworks to cite**

- NIST AI Risk Management Framework: Govern, Map, Measure, Manage.
- EU AI Act: recruitment tools are high-risk (Annex III). The Digital Omnibus moved these obligations to 2 December 2027.
- GDPR Article 22: limits on solely automated decisions.
- NYC Local Law 144: bias audits for automated hiring tools.

The app will say it supports an initial assessment and is not a legal compliance determination.

## 7. Security and validation

- Passwords hashed with Argon2.
- Short-lived signed token in an HttpOnly, Secure, SameSite cookie.
- Every query filtered by owner; another user's record returns 404.
- Server-side validation (lengths, enums, no unknown fields), repeated in the forms.
- Rate limit on login, origin check on writes, security headers.
- Secrets in environment variables; `.env.example` only in Git.

## 8. Screens

1. Log in / register
2. Dashboard: summary strip, risk chart, systems table with filters
3. Register system
4. System detail: overview, risks, recommendations, activity

Look: light theme, sidebar layout, blue primary `#2563EB`, Plus Jakarta Sans. Risk levels always show a text label and icon as well as colour.

## 9. Build order

| Step | Done when |
|---|---|
| 1. Scaffold and database | Both apps run locally and migrations apply. |
| 2. Authentication | Protected routes reject signed-out requests; tests pass. |
| 3. Registry | A system can be added and listed. |
| 4. Assessment and recommendations | A risk produces actions that can be ticked off. |
| 5. Dashboard | Counts match the seeded data. |
| 6. Checks | Tests, build, keyboard and mobile pass. |
| 7. Deploy and document | Live link works; README, screenshots and notes are in the repo. |

