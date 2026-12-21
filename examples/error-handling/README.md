
# Jitar | Custom Error Handling example

This example demonstrates how custom errors are supported, and how to control the status code of a response.

The application is a simple setup for exporting sales reports.
Getting a report that doesn't exist results in an error that is caught when trying to export it.

## How it works

The *ReportNotFound* error is thrown by `getReport`. What happens next depends on the caller.

| Caller | Result |
|---|---|
| `exportReport` | Catches the error. It's still a *ReportNotFound* error, also when `getReport` runs on another worker. |
| A client | Gets a response with status code 404, because the error extends Jitar's *NotFound* error. An error that doesn't extend one of Jitar's errors gets status code 500. |

Custom errors must be added to a segment that is loaded by all workers that use them. Jitar's own errors are always available.

## Project setup

**Functions**

* getReport (`src/getReport.ts`)
* exportReport (`src/exportReport.ts`)

**Data model**

* ReportNotFound (`src/ReportNotFound.ts`)

**Segments**

* Data - contains the *getReport* procedure (`segments/data.json`)
* Process - contains the *exportReport* procedure (`segments/process.json`)
* Errors - contains the custom error class, shared by both workers (`segments/errors.json`)

**Services**

Development

* Standalone - loads all segments (`services/standalone.json`)

Production

* Gateway (`services/gateway.json`)
* Data - loads the *data* and *errors* segments (`services/data.json`)
* Process - loads the *process* and *errors* segments (`services/process.json`)

## Running the example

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
