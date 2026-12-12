# IOT Auth Manager

IOT Auth Manager is a PostgreSQL-backed authentication service for IoT devices. It registers devices, verifies their credentials, and issues RS256-signed JWTs with configurable audiences and lifetimes. API gateways such as APISIX and downstream services can verify those tokens using the published public key.


<img width="2312" height="1284" alt="image" src="https://github.com/user-attachments/assets/ffdfdf13-ab05-4170-8954-ca1804a8ee55" />

## Directory Structure
- clients - implementation of client devices registering to service and maintaing secret, refresh, etc.
- middelware - Standard authenticate middelwear and example of how to use in express projects
- service - Main DIR containing the authentication mmanager service

## Setup

Configure PostgreSQL in `.env` and start the service locally or with Docker Compose. [Quickstart](docs/quickstart.md)

## Documentation

- [Database seeding](docs/database-seeding.md)
- [JWT token configurations](docs/jwt-token-configs.md) - set up default and named configurations in PostgreSQL and select them when refreshing a token.
- [API reference](docs/API.md)
- [Middleware guide](docs/middleware.md)
