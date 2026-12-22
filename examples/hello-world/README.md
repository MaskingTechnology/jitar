
# Jitar | Hello World example

This example demonstrates the simplest Jitar application possible.

The application says hello to the given name.

## How it works

A procedure is a normal async function. To make it callable, it's added to a segment (`segments/default.json`) with public access. Jitar then creates an RPC endpoint for it, named after its module: `/rpc/sayHello`.

The arguments can be provided in the query string of a GET request, or in the JSON body of a POST request. The `name` parameter has a default value, so it's optional. The [RPC API documentation](https://jitar.dev/integrate/rpc-api#arguments) shows how other kinds of parameters, like rest and destructured parameters, are provided.

## Project setup

**Functions**

* sayHello (`src/sayHello.ts`)

**Segments**

* Default - contains the *sayHello* procedure (`segments/default.json`)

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

The ``requests.http`` file contains example requests to call the procedure with the GET and POST method.
