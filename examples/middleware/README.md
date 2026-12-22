
# Jitar | Middleware example

This example demonstrates how to create and add middleware.

The application implements three simple middlewares: one for logging, one for redirecting and one for setting an argument.

## How it works

A middleware is a class with a `handle` method. Its module exports an instance, which is added to the `middleware` of a service configuration. Middleware is executed in the order of registration.

Each middleware calls `next()` to pass the request on. It can change the request before that call, and the response after it.

| Middleware | What it does |
|---|---|
| Logging | Logs the result of each request. |
| Redirect | Adds a `Location` header to the response of the *redirect* procedure, so it becomes a redirect (302). |
| Argument | Sets the `*name` argument. The `*` makes it optional: only procedures with a `name` parameter receive it, like *hello*. |

## Project setup

**Functions**

* hello (`src/hello.ts`)
* ping (`src/ping.ts`)
* redirect (`src/redirect.ts`)

**Segments**

* Default - contains all the procedures (`segments/default.json`)

**Services**

* Standalone - contains all the middlewares (`services/standalone.json`)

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

The ``requests.http`` file contains example requests to call the procedures.
