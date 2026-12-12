# Database seeding

`npm run seed` applies [`src/data/seed.sql`](../src/data/seed.sql) to the existing PostgreSQL database configured in `.env`. It creates missing service tables and indexes and can be run again against an already initialized database. The script requires a PostgreSQL user with permission to create the schema objects. It exits with status 1 if setup fails.

**Local startup.** Run `npm run seed` before starting the service with `npm start`.

**Docker Compose.** The one-shot `db-init` container runs `npm run seed`. Compose starts `iot-auth-manager` only after `db-init` exits successfully. The init container uses `PGHOST` from `.env`. The API container uses `DOCKER_PGHOST`, which defaults to `host.docker.internal`. Set both to addresses that reach the same PostgreSQL instance from their respective containers.

On every startup, the API checks the existing schema before opening its HTTP port. It logs any missing or mismatched schema definitions and exits with status 1.
