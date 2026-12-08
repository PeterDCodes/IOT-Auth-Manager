# IOT Auth Manager

IOT Auth Manager is a PostgreSQL-backed authentication service for IoT devices. It registers devices, verifies their credentials, and issues RS256-signed JWTs with configurable audiences and lifetimes. API gateways such as APISIX and downstream services can verify those tokens using the published public key.


<img width="2312" height="1284" alt="image" src="https://github.com/user-attachments/assets/ffdfdf13-ab05-4170-8954-ca1804a8ee55" />

## Directory Structure
- clients - implementation of client devices registering to service and maintaing secret, refresh, etc.
- middelware - Standard authenticate middelwear and example of how to use in express projects
- service - Main DIR containing the authentication mmanager service

## Setup

Configure PostgreSQL in `.env`, seed the database, and start the service locally or with Docker Compose. [Quickstart](docs/quickstart.md)

## Documentation

- [JWT token configurations](docs/jwt-token-configs.md) - set up default and named configurations in PostgreSQL and select them when refreshing a token.

## Authentication contract

1. Register a device with `authenticate: 1` and retain the returned `uuid` and `secret`.
2. Send those credentials to `/refresh` to receive an RS256 access token.
3. Send the token to protected APIs as `Authorization: Bearer <access_token>`.

<img width="2474" height="1062" alt="image" src="https://github.com/user-attachments/assets/1815f437-4f49-40f9-90fc-82de74ad82dc" />

The token contains `uuid`, `sub`, `iss`, `aud`, `iat`, and `exp`. APIs must verify the RS256 signature, issuer, audience, and expiry.

## Routes

### `GET /`

Returns `200` with `IOT-AUTH-SERVER` as plain text.

### `POST /register`

Request body:

```json
{
  "name": "Sensor 1",
  "serial_number": "SN-001",
  "mac_addr": "00:00:00:00:00:01",
  "ip": "192.0.2.10",
  "authenticate": 1
}
```

If `REGISTRATION_CODE` is set, include it in the `x-registration-code` header.

Returns `200`:

```json
{
  "message": "Device successfully registered and authenticated",
  "uuid": "123e4567-e89b-42d3-a456-426614174000",
  "secret": "device-secret"
}
```

With `authenticate: 1`, the service creates an authentication record and returns the UUID and secret. Omit `authenticate` to register an inventory record only.

Returns `400` for missing fields or `403` for an invalid registration code.

### `POST /refresh`

Request body:

```json
{ "uuid": "123e4567-e89b-42d3-a456-426614174000", "secret": "device-secret" }
```

Returns `200`:

```json
{
  "access_token": "eyJ...",
  "token_type": "Bearer",
  "expires_in": "15m"
}
```

Returns `400` for missing credentials or `403` when the device is unknown, inactive, or the secret is invalid.

### `GET /devices`

Returns `200` with an array of device inventory records. Each record contains `uuid`, `name`, `asset_code`, `type`, `model`, `serial_number`, `mac_addr`, `ip`, `dt_record`, and `dt_updated`.

The `device_authentication` table stores the timestamp of the most recent successful refresh in `dt_last_refresh`. Device reads omit authentication state and secret hashes.

### `GET /devices/:uuid`

Returns `200` with one device in the same shape, or `404` if it does not exist.

### `GET /.well-known/jwks.json`

Returns `200` with the RS256 public key as a JSON Web Key Set. The key has `kid: "auth-key-1"`, `use: "sig"`, and `alg: "RS256"`.

All other routes return `404`.

<img width="2488" height="814" alt="image" src="https://github.com/user-attachments/assets/50b30d15-e84e-4965-bf40-386dc6a6c973" />

## Express middleware

Fetch the public key and use the same issuer and audience configured on the auth service:

```js
import { KeyManager, createAuthenticate } from "auth-middleware"

const keys = new KeyManager("./", "http://localhost:3000/.well-known/jwks.json")
const publicKey = await keys.fetchAndStore()
const authenticate = createAuthenticate({
  publicKey,
  issuer: process.env.ISSUER,
  audience: process.env.AUDIENCE
})

app.get("/protected", authenticate, (req, res) => {
  res.json({ uuid: req.auth.uuid })
})
```

Missing, invalid, or expired bearer tokens return `401`. Verified claims are available as `req.auth`.
