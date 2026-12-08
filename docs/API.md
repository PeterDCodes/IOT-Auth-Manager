# IOT Auth Service API

The service stores device inventory separately from authentication state. Run `npm run seed` from the repository root to create the v2 PostgreSQL schema.

## Authentication contract

1. Register a device with `authenticate: 1` and retain the returned `uuid` and `secret`.
2. Send those credentials to `/refresh` to receive an RS256 access token.
3. Send the token to protected APIs as `Authorization: Bearer <access_token>`.

<img width="2474" height="1062" alt="image" src="https://github.com/user-attachments/assets/1815f437-4f49-40f9-90fc-82de74ad82dc" />

The token contains `uuid`, `sub`, `iss`, `aud`, `iat`, and `exp`. APIs must verify the RS256 signature, issuer, audience, and expiry.

## Health check

`GET /`

Returns `200` with `IOT-AUTH-SERVER` as plain text.

## Register a device

`POST /register`

If `REGISTRATION_CODE` is configured, send it in the `x-registration-code` header.

```json
{
  "name": "MDI-Tablet-1",
  "serial_number": "WS-2026-0001",
  "mac_addr": "00:1A:2B:3C:4D:5E",
  "asset_code": "EAM-15432",
  "type": 12,
  "model": 1,
  "ip": "127.0.0.1",
  "authenticate": 1
}
```

`name`, `serial_number`, and `mac_addr` are required, non-empty strings of at most 100 characters. They must each be unique; name and MAC comparisons are case-insensitive. `asset_code` is an optional string of at most 100 characters and `ip` is an optional string of at most 45 characters. The service does not validate MAC or IP formatting. `type` and `model` are optional integer references.

Only `authenticate: 1` creates an authentication record and secret. Its response is:

```json
{
  "message": "Device successfully registered and authenticated",
  "uuid": "123e4567-e89b-42d3-a456-426614174000",
  "secret": "one-time-secret"
}
```

All other integer values, or an omitted `authenticate`, register inventory only:

```json
{
  "message": "Device successfully registered"
}
```

Registration returns `200` on success, `400` for an invalid request, or `403` for an invalid registration code.

## Refresh an access token

`POST /refresh`

```json
{
  "uuid": "123e4567-e89b-42d3-a456-426614174000",
  "secret": "one-time-secret"
}
```

On success, the service returns `200` with the signed credential.

```json
{
  "access_token": "eyJ...",
  "token_type": "Bearer",
  "expires_in": "15m",
  "config": "default"
}
```

Omit `config` to select the `default` database configuration or supply a name to select another. If the selected name has no active row, the token uses `ISSUER`, `AUDIENCE`, and `EXPIRES_IN` from `.env`, and the response reports `config: "default"`. The service returns `400` for invalid input. It returns `403` if the device is unknown or inactive, or if the secret is invalid. [JWT token configurations](jwt-token-configs.md)

## Read APIs

- `GET /devices` and `GET /devices/:uuid`
- `GET /device-types` and `GET /device-types/:cd_device_type`
- `GET /device-models` and `GET /device-models/:cd_device_model`
- `GET /device-deployments` and `GET /device-deployments/:cd_deployment`

Collection endpoints return arrays ordered by their database identity. Detail endpoints return `404` when the requested record does not exist. Authentication secret hashes are never included in device responses.

Device collection and detail responses use the same record shape. Each record contains `uuid`, `name`, `asset_code`, `type`, `model`, `serial_number`, `mac_addr`, `ip`, `dt_record`, and `dt_updated`. Device reads omit authentication state. The `device_authentication` table records the most recent successful refresh in `dt_last_refresh`.

## Public signing key

`GET /.well-known/jwks.json`

Returns `200` with the RS256 public key as a JSON Web Key Set. The key has `kid: "auth-key-1"`, `use: "sig"`, and `alg: "RS256"`.

All other routes return `404`.

<img width="2488" height="814" alt="image" src="https://github.com/user-attachments/assets/50b30d15-e84e-4965-bf40-386dc6a6c973" />

For a downstream service example, see the [middleware guide](middleware.md).
