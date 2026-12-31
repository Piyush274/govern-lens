from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from .config import get_settings
from .routers import auth, dashboard, risks, systems

app = FastAPI(
    title="GovernLens API",
    version="1.0.0",
    description="Register AI systems, assess their risks and track how each is addressed.",
)

SAFE_METHODS = {"GET", "HEAD", "OPTIONS"}


@app.middleware("http")
async def protect(request: Request, call_next):
    # CSRF defence in depth on top of SameSite=Lax: browsers send Origin on writes.
    origin = request.headers.get("origin")
    if request.method not in SAFE_METHODS and origin and origin not in get_settings().origins:
        return JSONResponse({"detail": "Origin not allowed"}, status_code=403)
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Cache-Control"] = "no-store"
    return response


@app.get("/health", tags=["health"])
def health():
    return {"status": "ok"}


for router in (auth.router, systems.router, risks.router, dashboard.router):
    app.include_router(router)
