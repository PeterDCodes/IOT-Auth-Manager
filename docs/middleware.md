# Middleware

A downstream service can verify device requests using the public signing key published by IOT Auth Manager. Devices send an access token from `POST /refresh` in the `Authorization: Bearer <token>` header. The receiving service verifies the RS256 signature and checks that the issuer, audience, and expiration match what it accepts. The private signing key stays with IOT Auth Manager.

## Set up a protected Express service

Start IOT Auth Manager and identify the issuer and audience in the JWT configuration your devices select. Use the audience assigned to this downstream service. [Quickstart](quickstart.md) · [JWT token configurations](jwt-token-configs.md)

In a separate project with Node.js 22 or later, install Express and jsonwebtoken.

```sh
npm init -y
npm install express jsonwebtoken
```

Save the following as `service.mjs`. It fetches the public key at startup from the configured JWKS URL. Use an HTTPS URL for a remote deployment.

```js
import { createPublicKey } from "node:crypto"
import express from "express"
import jwt from "jsonwebtoken"

const { JWKS_URL, ISSUER, AUDIENCE } = process.env
if (!JWKS_URL || !ISSUER || !AUDIENCE) {
  throw new Error("Set JWKS_URL, ISSUER, and AUDIENCE")
}

const response = await fetch(JWKS_URL, { signal: AbortSignal.timeout(5000) })
if (!response.ok) {
  throw new Error(`JWKS request failed with HTTP ${response.status}`)
}

const { keys } = await response.json()
const jwk = keys.find(({ kty, use, alg }) =>
  kty === "RSA" && use === "sig" && alg === "RS256"
)
if (!jwk) {
  throw new Error("No RS256 signing key found")
}
const publicKey = createPublicKey({ key: jwk, format: "jwk" })

function authenticate(req, res, next) {
  const bearer = /^Bearer ([^\s]+)$/i.exec(req.get("authorization") ?? "")
  if (!bearer) {
    return res.set("WWW-Authenticate", "Bearer").sendStatus(401)
  }

  let claims
  try {
    claims = jwt.verify(bearer[1], publicKey, {
      algorithms: ["RS256"],
      issuer: ISSUER,
      audience: AUDIENCE
    })
  } catch {
    return res.set("WWW-Authenticate", "Bearer").sendStatus(401)
  }

  if (typeof claims.exp !== "number" ||
      typeof claims.uuid !== "string" || claims.uuid !== claims.sub) {
    return res.set("WWW-Authenticate", "Bearer").sendStatus(401)
  }

  req.auth = claims
  next()
}

const app = express()
app.get("/protected", authenticate, (req, res) => {
  res.json({ uuid: req.auth.uuid })
})
app.listen(3001)
```

Set the issuer and audience below to the values in your database configuration, then start the service.

```sh
JWKS_URL=http://localhost:3000/.well-known/jwks.json \
  ISSUER=my-auth-service AUDIENCE=my-device-api node service.mjs
```

This example loads one signing key at startup. Restart the downstream service after rotating the signing key so it fetches the current public key.

## Call the protected route

Register a device for authentication, then exchange its UUID and secret for an access token. Set `ACCESS_TOKEN` to the returned `access_token` value. [API reference](API.md)

```sh
curl -i http://localhost:3001/protected \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

A valid token returns `200` with the verified device UUID. A missing token, invalid signature, expired token, or mismatched issuer or audience returns `401`. Use the verified UUID in `req.auth` when applying device-specific permissions.
