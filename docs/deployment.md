# Deploying IOT Auth Manager

IOT Auth Manager manages device registrations and credentials, issues RS256 access tokens, and publishes the signing public key. It uses PostgreSQL for device data and token configuration. Use the upstream release documentation for the device API, database schema, and supported configuration. [IOT Auth Manager project](https://github.com/PeterDCodes/IOT-Auth-Manager)

## Prepare the service

1. Select the release you plan to deploy. Provision a PostgreSQL database reachable from the service and initialize its schema using that release's seeding workflow. [Database seeding for v1.0.1](https://github.com/PeterDCodes/IOT-Auth-Manager/blob/v1.0.1/docs/database-seeding.md)
2. Configure database connectivity, the RS256 signing key pair, and the token issuer, audience, and lifetime. Keep the private key with the signing service and distribute the matching public key to gateways and other token verifiers.
3. Start the service on a private network. Confirm that it can reach PostgreSQL and that an authorized test device can obtain a token through the intended entry point. [IOT Auth Manager quickstart for v1.0.1](https://github.com/PeterDCodes/IOT-Auth-Manager/blob/v1.0.1/docs/quickstart.md)

## Choose where to run it

- **Single site.** Run IOT Auth Manager and PostgreSQL where the site's gateway can reach the service. Keep the service port and database off the device network.
- **Central service for multiple sites.** Use a shared service and database to operate one device inventory and signing authority. Sites need connectivity to the central service for registration and token refresh.
- **Site-local services.** Run a service and database at each site when sites need to issue tokens during WAN outages. Each site manages its own inventory and signing keys. Plan device migration and database replication separately if the deployment requires them.

## Operate the service

- Protect device registration during commissioning. Set a registration code where appropriate and restrict direct access to the service and database.
- Protect and back up the signing private key. Mount it read-only when running the service in a container. Coordinate signing-key changes with downstream token verifiers.
- Set token lifetimes with device deactivation in mind. A gateway that verifies JWTs locally can continue accepting an already-issued token until it expires.
- Back up PostgreSQL and test recovery. Plan service availability, database failover, and recovery based on how long devices can operate without refreshing their tokens.
- Monitor registration and token refresh failures, service health, database capacity, and clock synchronization.
