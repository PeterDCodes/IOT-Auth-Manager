# Quickstart

Run the commands from the repository root. You’ll need a running PostgreSQL server and an existing database for the service. The PostgreSQL user must be able to connect and create tables in that database. Use Node.js 22 or later for local setup, or Docker with Compose for container setup.

## 1. Configure `.env`

```sh
cp .env-sample .env
```

Set these values in `.env` to match your PostgreSQL connection.

| Variable | Value |
| --- | --- |
| `PGHOST` | PostgreSQL hostname, such as `localhost` |
| `PGPORT` | PostgreSQL port, usually `5432` |
| `PGDATABASE` | Name of the existing database |
| `PGUSER` | PostgreSQL user |
| `PGPASSWORD` | Password for that user |

Set `ISSUER`, `AUDIENCE`, and `EXPIRES_IN` for your JWTs. Keep the sample key paths when using `make keys` below. Replace the sample `REGISTRATION_CODE` with your own value if you want to require a code for device registration, or remove it to disable that check. Keep `.env` out of Git.

## 2. Generate signing keys and start the service

For a new installation with the sample key paths, run `make keys` once. It requires OpenSSL and replaces any existing key pair at those paths. If you already have signing keys, set `JWT_PRIVATE_KEY_PATH` and `JWT_PUBLIC_KEY_PATH` to those files.

### Run locally

Use a `PGHOST` reachable from your host. Wait for the seed command to report success before starting the API. [Database seeding](database-seeding.md)

```sh
npm ci
npm run seed
npm start
```

### Run with Docker Compose

Set `PGHOST` for the `db-init` container and `DOCKER_PGHOST` for the API container so both reach the same PostgreSQL instance. The API defaults to `host.docker.internal`. Compose runs the seed in `db-init` before starting the API and mounts the configured JWT keys read-only. [Database seeding](database-seeding.md)

```sh
docker build -t iot-auth-manager:latest .
docker compose up -d
```

### Verify startup

```sh
curl -fsS http://localhost:3000/
```

The service responds with `IOT-AUTH-SERVER`.
