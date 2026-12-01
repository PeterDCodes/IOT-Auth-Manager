# Docker project

The basic Docker deployment consists of the standard services required to run Apache APISIX, along with the core service for IOT device management and two example upstreams. See the [Docker Compose file](../APISIX/docker-compose.yaml) for the stack configuration.

For more on APISIX deployment, see the [Apache APISIX documentation](https://apisix.apache.org/).

<img width="1634" height="900" alt="image" src="https://github.com/user-attachments/assets/49628ac6-b481-4751-82d8-5abde535531a" />

## Services

- `apisix` runs the Apache APISIX gateway.
- `etcd` (container name `apisix-etcd`) is the key-value store for APISIX configuration.
- `iot-auth-manager` handles IOT device registration, management, and JWT distribution.
- `mosquitto` is the example MQTT upstream for MQTT over TLS with JWT authentication.
- `example-api` is the example HTTP upstream for HTTPS with JWT authentication.

All services run on a shared Docker network. You can change the published host ports to suit your setup. If you change the port an upstream listens on inside its container, update the corresponding APISIX upstream configuration to match.

## Dependencies

The stack assumes an external PostgreSQL database is available and has been seeded with the tables IOT Auth Manager needs. See the [README setup instructions](../README.md#setup) for the seed command. Configure the database connection in `APISIX/.env` before deploying the Compose project.
