
# Jitar | Health Check example

This example demonstrates how to create health checks and request the health of a service.

There is no application for this example, only a health check that is registered at the Jitar server.

## How it works

A health check is a module that exports an instance with a `name` and an `isHealthy` method. It's added to the `healthChecks` of a service configuration.

Every service provides two endpoints for its health:

* `/health/status` returns `true` when all health checks pass.
* `/health` returns the result of each health check, by its name.

A gateway uses the health of its workers to decide where to send requests. See the [load balancing example](../load-balancing/README.md).

## Project setup

**Health checks**

* DatabaseHealthCheck (`src/databaseHealthCheck.ts`)

**Segments**

* Default - empty, because there are no procedures (`segments/default.json`)

**Services**

* Standalone - loads the *default* segment and the health check (`services/standalone.json`)

## Running the example

1\. Install Jitar by running the following command from the root directory of the example.

```bash
npm install
```

2\. Next, build the application by running the following command.

```bash
npm run build
```

3\. Then start Jitar with the following command from the same directory.

```bash
npm run standalone
```

The ``requests.http`` file contains example requests to get the health of the service.
