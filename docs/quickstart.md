# Quickstart

Run the commands from the repository root. You’ll need Node.js 22 or later, a running PostgreSQL server, and an existing empty database for the service. The PostgreSQL user must be able to connect and create tables in that database. For the Docker option, you’ll also need Docker with Compose.

## 1. Configure `.env`

```sh
cp .env-sample .env
```

Set these values in `.env` to match your PostgreSQL connection. The seed command runs on your host, so use a host and port reachable from there.

| Variable | Value |
| --- | --- |
| `PGHOST` | PostgreSQL hostname, such as `localhost` |
| `PGPORT` | PostgreSQL port, usually `5432` |
| `PGDATABASE` | Name of the existing database |
| `PGUSER` | PostgreSQL user |
| `PGPASSWORD` | Password for that user |

Set `ISSUER`, `AUDIENCE`, and `EXPIRES_IN` for your JWTs. Keep the sample key paths when using `make keys` below. Replace the sample `REGISTRATION_CODE` with your own value if you want to require a code for device registration, or remove it to disable that check. Keep `.env` out of Git.

## 2. Install dependencies and seed the database

```sh
npm ci
npm run seed
```

The seed command creates the service schema in the database configured in `.env`. Wait for the success message before starting the service.

## 3. Generate signing keys and start the service

For a new installation with the sample key paths, run `make keys` once. It requires OpenSSL and replaces any existing key pair at those paths. If you already have signing keys, set `JWT_PRIVATE_KEY_PATH` and `JWT_PUBLIC_KEY_PATH` to those files.

### Run locally

```sh
npm start
```

### Run with Docker Compose

Compose uses `host.docker.internal` by default to reach PostgreSQL on the Docker host. Set `DOCKER_PGHOST` in `.env` if the container needs a different hostname. Ensure PostgreSQL accepts connections from the container. Compose mounts the configured JWT key files read-only.

```sh
docker compose up -d --build
```

### Verify startup

```sh
curl -fsS http://localhost:3000/
```

The service responds with `IOT-AUTH-SERVER`.
