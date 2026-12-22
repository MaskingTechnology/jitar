
# Jitar | Segmentation example

This example demonstrates how to distribute an application in production.

The application is a simple report creation that separates the data from the processing.

## How it works

The procedures are divided over two segments: *data* contains `getData`, and *process* contains `createStatistics` and `createReport`. The application code doesn't know about this division. It imports and calls the procedures like any other function.

| Setup | Services | `createReport` calls `getData` |
|---|---|---|
| Development | A standalone service that loads both segments | Locally |
| Production | A gateway and a worker per segment | Remotely, through the gateway |

Jitar decides this from the segments a worker loads. `createStatistics` is in the same segment as `createReport`, so it's always called locally.

The workers register at the gateway when they start, so the gateway must be started first.

## Project setup

**Functions**

* getData (`src/reporting/getData.ts`)
* createStatistics (`src/reporting/createStatistics.ts`)
* createReport (`src/reporting/createReport.ts`)

**Segments**

* Data - contains the *data* procedure (`segments/data.json`)
* Process - contains the *process* procedures (`segments/process.json`)

**Services**

Development

* Standalone - loads both segments (`services/standalone.json`)

Production

* Gateway (`services/gateway.json`)
* Data - loads the *data* segment (`services/data.json`)
* Process - loads the *process* segment (`services/process.json`)

## Running the example (production)

1\. Install Jitar by running the following command from the root directory of the example.

```bash
npm install
```

2\. Next, build the application by running the following command.

```bash
npm run build
```

To start Jitar we need three terminal sessions to start the gateway, and workers separately. The starting order is of importance.

**Gateway** (terminal 1)

```bash
npm run gateway
```

**Data segment** (terminal 2)

```bash
npm run worker-data
```

**Process segment** (terminal 3)

```bash
npm run worker-process
```

The ``requests.http`` file contains example requests to call the procedures.
