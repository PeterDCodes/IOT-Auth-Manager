# TLS in APISIX

APISIX uses TLS to protect the device secret during token refresh and the JWT during MQTT connection setup.

## HTTPS for IOT Auth Manager

HTTPS is enabled on port `9443` in [config.yaml](../APISIX/config.yaml). APISIX still listens for HTTP on `9080`, but the [IOT Auth Manager route](../APISIX/scripts/setup-auth-manager.sh) only matches `/auth/*` over HTTPS. Use `https://localhost:9443/auth/refresh` to refresh a token locally.

## MQTT over TLS

The MQTT client connects to APISIX on port `9100` and sends the JWT as the password in its MQTT CONNECT packet. TCP carries the bytes. The [MQTT plugin](../APISIX/custom-plugins/apisix/stream/plugins/mqtt-auth-proxy.lua) reads the CONNECT packet after APISIX decrypts it, then checks the JWT signature and expiry. If the check passes, APISIX lets the connection through to Mosquitto. Broker authentication can be disabled when only APISIX can reach the broker. [MQTT authentication](mqtt-authentication.md)

## Why verify the certificate?

TLS encrypts the connection so someone listening on the network can't read the JWT. Without certificate verification, an attacker can impersonate APISIX and capture the JWT. RS256 signs the token. Anyone who gets a copy can still use it to connect until it expires.

For local testing, run `bash tls/self-cert.sh` from `APISIX/`. It creates `server.crt` and `server.key` for `localhost`. Register the pair in APISIX as an SSL resource for `localhost`, then give the client a copy of `server.crt` to trust. Connect using `localhost` so the name matches the cert. The [Paho test client](../clients/mqtt/mqtt-tls.py) currently skips verification. To verify the cert, use `ssl.create_default_context(cafile="server.crt")`.

For production, use a cert for the gateway hostname from a public CA or a company CA your devices trust. The server key stays with APISIX. Devices use their JWT for authentication, so they don't need their own TLS certificates. [APISIX certificate setup](https://apisix.apache.org/docs/apisix/certificate/)
