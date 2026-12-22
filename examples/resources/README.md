
# Jitar | Resources example

This example demonstrates how to use resources in a Jitar application.

The application creates and fills a database before the server starts.
When the application gets shut down, the database gets cleared.

## How it works

The standalone service runs a set up script before it starts, and a tear down script after it stops (`setUp` and `tearDown` in `services/standalone.json`). The set up script fills the database, and the tear down script clears it. When a set up script fails, Jitar doesn't start.

The database module holds state, so it's declared as a resource (`resources/database.json`). This tells Jitar that all segments in the same process must share one instance of it. Separate workers each have their own instance, so they don't share this in-memory state.

## Project setup

**Functions**

* getData (`src/getData.ts`)

**Segments**

* Default - contains the *getData* procedure (`segments/default.json`)

**Services**

* Standalone (`services/standalone.json`)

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

The ``requests.http`` file contains an example request to call the procedure.
