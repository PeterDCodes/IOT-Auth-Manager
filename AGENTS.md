# Repository Guidelines

## Project Structure

`src/main.js` starts the Express API for device registration, credential refresh, and JWKS publication. Feature modules under `src/domains/` expose routes through `index.js` and keep validation and database queries in domain-specific files. PostgreSQL access, schema SQL, and seeding live in `src/data/`. Key helpers and generation scripts live in `src/keys/`. Look in `test/` for tests and HTTP fixtures, `examples/` for client and middleware examples, `analytics/grafana.json` for the Grafana dashboard, and `docs/API.md` for the API reference.

## Setup and Development

- Use Node.js 22 or later. Run `npm install` from the root with the local `../middleware` dependency available. Copy `.env-sample` to `.env` and configure PostgreSQL and JWT settings.
- Run `make keys` for a fresh setup and `npm run seed` to initialize a new PostgreSQL database. Regenerating keys replaces the signing pair. Keep private keys and local credentials out of Git.
- Run `npm start` or `make server` to start the API on port 3000. Run `make docker` to build and start it with Docker Compose.

## Coding Style

Use JavaScript ES modules with explicit `.js` extensions on relative imports. Follow nearby formatting, using two-space indentation and double-quoted strings in new service code. Use camelCase for functions and variables and keep the existing module names, such as `routes.js` and `validation.js`. The package defines no lint or format scripts.

## Testing

Use `node:test` and `node:assert/strict`. Name new test files `*.test.js` and describe the behavior or HTTP response in each test name. Run validation tests with `node --test test/validation.test.js`. Run `make test-service` and `make test-example` with their respective servers running. Set `SERVICE_URL` and `EXAMPLE_URL` to override the default ports of 3000 and 3001. `npm test` runs the full suite. No coverage threshold is configured.

## Commits and Pull Requests

Recent commits use short, lowercase summaries without prefixes, such as `removed obsolete sql seeds`. In pull requests, summarize the change, link relevant issues, and record the tests run. Update `docs/API.md` when changing the API contract.
