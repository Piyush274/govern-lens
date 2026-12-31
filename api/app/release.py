"""Build step on Vercel: apply migrations, then optionally create the demo account.

Running here means the database URL only ever lives in the host's settings.
"""

import os

from alembic import command
from alembic.config import Config

from . import seed


def main() -> None:
    if not os.environ.get("DATABASE_URL"):
        print("DATABASE_URL is not set; skipping migrations.")
        return
    command.upgrade(Config("alembic.ini"), "head")
    if os.environ.get("SEED_EMAIL") and os.environ.get("SEED_PASSWORD"):
        seed.main()


if __name__ == "__main__":
    main()
