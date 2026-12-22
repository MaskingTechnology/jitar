
# Jitar | Multi Version example

This example demonstrates how to create multiple versions for a procedure and how to register them as versioned procedures in a segment.

The application holds two different versions of an employee.
Both versions can be requested independently.

## How it works

Both functions are in the same module. They're registered under the same name with the `as` property, each with its own version.

| Export | Registered as | Version | Access |
|---|---|---|---|
| getEmployee | getEmployee | 1.0.0 | public |
| getEmployeeV2 | getEmployee | 2.0.0 | protected |

A client chooses the version with the `X-Jitar-Procedure-Version` header. Version 2 is protected, so it also requires the trust key that's configured in the standalone service.

## Project setup

**Functions**

* getEmployee (`src/getEmployee.ts`)
* getEmployeeV2 (`src/getEmployee.ts`)

**Segments**

* Default - contains all procedures (`segments/default.json`)

**Services**

* Standalone - loads the *Default* segment (`services/standalone.json`)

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

The ``requests.http`` file contains example requests to call the procedure.
