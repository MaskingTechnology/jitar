---
description: How to replace Jitar with hand-written APIs and services, and how to keep that path open while using Jitar.
---

# Migrating away from Jitar

Jitar lives in configuration, not in your functions, so leaving it mostly means *adding* what Jitar generated for you. Your functions stay as they are.

## Keep the exit open

While using Jitar, a few habits keep a later migration small:

* Build your own error classes on top of Jitar's, so only their base classes import from Jitar.
* Pass what functions need as arguments, instead of reading the [request context](../concepts/functions#the-request-context) through `this`.
* Keep middleware thin, with the actual logic in plain modules.

## Steps

### 1. Choose an architecture

Look at your services configuration. A single standalone or worker means a monolithic API. Several workers with their own segments map to separate services.

### 2. Build the APIs

Create an endpoint for every `public` function, and for every `protected` function that another service calls. Call the function from the endpoint. Arguments arrive as JSON, so rebuild class instances from the request data before the call, and choose how to serialize dates, maps and errors.

### 3. Replace the remote calls

Where code imports a function that will run in another service, replace the import with an API client that calls the new endpoint. In the frontend, remove the Vite plugin and call the API instead.

### 4. Replace the services

| Jitar service | Replace with |
|:--|:--|
| Standalone, worker | Your API server (Express, Fastify, Hono, …) |
| Repository | A web server or CDN for the frontend files |
| Gateway | A load balancer, API gateway or service discovery |
| Proxy | A reverse proxy |

Move middleware to your web framework, set up and tear down scripts to your application's start and stop, and health checks to health endpoints.

### 5. Replace the errors

Change the base classes of your errors, and map them to status codes in your API layer.

Need help deciding? [Ask the community](./community).
