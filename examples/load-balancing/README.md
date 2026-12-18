
# Jitar | Load Balancing example

This example demonstrates how to load balance application segments by running them on multiple workers, and how the gateway stops using a worker that fails.

The application contains simple calculator tasks that are placed in a single segment.
Each of its functions can be used independently.

## How it works

The *calculator* segment is loaded by both workers. The gateway sends the requests for a procedure to these workers in turn (round robin).

### Failover

The gateway only sends requests to workers that are available. Every worker reports its state to the gateway, by default every 5 seconds. The workers in this example report every second (`reportInterval`), so changes are visible right away.

**Unhealthy worker**

A worker that fails one of its health checks reports itself as unavailable. The gateway skips it until it reports itself as healthy again.

The ``requests.http`` file contains requests to put worker 1 in maintenance and take it out again. They're sent to the worker directly, so they don't get balanced. While worker 1 is in maintenance, all calculator requests go to worker 2.

**Stopped worker**

A worker that stops (press Ctrl+C in its terminal) unregisters itself at the gateway, so it isn't used anymore. Start it again and the gateway uses it again.

**Crashed worker**

A worker that crashes can't unregister itself. The gateway stops using it when it hasn't reported for 6 seconds, and removes it after 18 seconds. The gateway checks this every 5 seconds (`monitorInterval`), so it can take up to 11 seconds before the worker isn't used anymore. Requests that are sent to it before that fail, because the gateway doesn't retry them on another worker.

These times can be configured: `unavailableThreshold` and `stoppedThreshold` in the `remoteWorker` configuration of the gateway, `monitorInterval` in the configuration of the gateway, and `reportInterval` in the configuration of the workers. Shorter times detect a crash sooner, but cause more traffic.

**Note:** In a real application, protect procedures like these. Anyone who can reach a worker could otherwise put it in maintenance. See the [access protection example](../access-protection/README.md).

## Project setup

**Functions**

* add (`src/calculator/add.ts`)
* subtract (`src/calculator/subtract.ts`)
* multiply (`src/calculator/multiply.ts`)
* divide (`src/calculator/divide.ts`)
* startMaintenance (`src/maintenance/startMaintenance.ts`)
* stopMaintenance (`src/maintenance/stopMaintenance.ts`)

**Health checks**

* Available - fails while the worker is in maintenance (`src/maintenance/maintenanceHealthCheck.ts`)

**Segments**

* Calculator - contains the *calculator* procedures (`segments/calculator.json`)
* Maintenance - contains the *maintenance* procedures (`segments/maintenance.json`)

**Services**

Development

* Standalone - loads the *calculator* segment (`services/standalone.json`)

Production

* Gateway (`services/gateway.json`)
* Worker 1 - loads the *calculator* and *maintenance* segments and the health check (`services/worker1.json`)
* Worker 2 - loads the *calculator* and *maintenance* segments and the health check (`services/worker2.json`)

## Running the example (load balanced)

1\. Install Jitar by running the following command from the root directory of the example.

```bash
npm install
```

2\. Next, build the application by running the following command.

```bash
npm run build
```

To start Jitar we need three terminal sessions to start the gateway and workers separately. The starting order is of importance.

**Gateway** (terminal 1)

```bash
npm run gateway
```

**Worker 1** (terminal 2)

```bash
npm run worker1
```

**Worker 2** (terminal 3)

```bash
npm run worker2
```

The ``requests.http`` file contains example requests to call the procedures.
Note that the requests are handled round robin by both workers per procedure. Each worker logs the requests it runs in its terminal.
