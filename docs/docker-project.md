# Docker project

The basic Docker deployment consists of the standard services required to run Apache APISIX, along with the core service for IOT device management and two example upstreams. See the [Docker Compose file](../APISIX/docker-compose.yaml) for the stack configuration.

For more on APISIX deployment, see the [Apache APISIX documentation](https://apisix.apache.org/).

```mermaid
---
config:
  layout: elk
---
flowchart LR
    subgraph Docker["Docker Compose Project"]
        direction TB

        APISIX["apisix"]
        ETCD["apisix-etcd"]
        AUTH["iot-auth-manager"]
        MQTT["mosquitto"]
        API["example_api"]

        APISIX ~~~ ETCD
        ETCD ~~~ AUTH
        AUTH ~~~ MQTT
        MQTT ~~~ API
    end

    APISIX --> P1[":9080"] --- D1["Default HTTP Port for APISIX"]
    APISIX --> P2[":9180"] --- D2["Default HTTP Admin Port for APISIX"]
    APISIX --> P3[":9433"] --- D3["Default HTTPS Port"]
    APISIX --> P4[":9100"] --- D4["TCP Streaming Port"]

    style Docker fill:#191e30,stroke:#2448bb,color:#fff
    style APISIX fill:#222d24,stroke:#44995c,color:#fff
    style ETCD fill:#222d24,stroke:#44995c,color:#fff
    style AUTH fill:#302e20,stroke:#a5a550,color:#fff
    style MQTT fill:#203030,stroke:#45999c,color:#fff
    style API fill:#302020,stroke:#b54444,color:#fff
```

## Services

- `apisix` runs the Apache APISIX gateway.
- `etcd` (container name `apisix-etcd`) is the key-value store for APISIX configuration.
- `iot-auth-manager` handles IOT device registration, management, and JWT distribution.
- `mosquitto` is the example MQTT upstream for MQTT over TLS with JWT authentication.
- `example-api` is the example HTTP upstream for HTTPS with JWT authentication.

All services run on a shared Docker network. You can change the published host ports to suit your setup. If you change the port an upstream listens on inside its container, update the corresponding APISIX upstream configuration to match.

## Dependencies

The stack assumes an external PostgreSQL database is available and has been seeded with the tables IOT Auth Manager needs. See the [README setup instructions](../README.md#setup) for the seed command. Configure the database connection in `APISIX/.env` before deploying the Compose project.
