
# Jitar | Custom Error Handling example

This example demonstrates how custom errors are supported.

The application is a simple setup for exporting sales data.
Getting the data results into an error that is caught when trying to export it.

## Project setup

**Functions**

* getData (`src/getData.ts`)
* exportData (`src/exportData.ts`)

**Data model**

* DatabaseError (`src/DatabaseError.ts`)

**Segments**

* Data - contains the *data* procedures (`segments/data.json`)
* Process - contains the *process* procedures (`segments/process.json`)
* Errors - contains the *DatabaseError* class, shared by both workers (`segments/errors.json`)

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
