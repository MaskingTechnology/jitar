
# Jitar | Authentication example

This example demonstrates how to add authentication and authorization to an application using middleware.

The application manages articles. Everyone can read them, only users can add them, and only an admin can delete them.
All changes are logged by an audit procedure that can't be called by clients.

## How it works

Authentication and authorization are separated, so they can run on different services.

```mermaid
flowchart LR
    Client -- token --> Gateway["Gateway<br/>authentication"]
    Gateway -- user --> Articles["Articles worker<br/>authorization"]
    Articles -- trust key --> Gateway
    Gateway -- trust key --> Audit["Audit worker"]
```

1. The client sends a token in the `Authorization` header.
1. The **authentication** middleware on the gateway looks up the user that belongs to the token, and adds it to the request as the `*user` argument. Without a valid token, only public procedures can be called (401 otherwise).
1. The **authorization** middleware on the articles worker checks if the user is allowed to call the procedure (403 otherwise).
1. The procedure gets the user if it has a `user` parameter.

| Procedure | Without token | John (author) | Jane (admin) |
|---|---|---|---|
| getArticles | Yes | Yes | Yes |
| addArticle | 401 | Yes | Yes |
| deleteArticle | 401 | 403 | Yes |
| logAction | 401 | 401 | 401 |

### Calls between workers

A call to a procedure on another worker also goes through the gateway, so the middleware runs again. The token of the client isn't part of this call. Instead, the worker adds its trust key. Both middlewares skip their checks if the trust key is valid (`src/security/isTrusted.ts`).

This makes the behavior the same for local and remote calls, because middleware never runs for local calls. It also means that a procedure that calls another procedure is responsible for who is allowed to do that.

The `logAction` procedure is *protected*, so it can only be called with a valid trust key.

For development, the *standalone* service runs both. The authentication middleware must be registered first, because middleware is executed in the order of registration.

## Project setup

**Functions**

* getArticles (`src/articles/getArticles.ts`)
* addArticle (`src/articles/addArticle.ts`)
* deleteArticle (`src/articles/deleteArticle.ts`)
* logAction (`src/audit/logAction.ts`)

**Data models**

* Article (`src/articles/Article.ts`)
* User (`src/security/User.ts`)

**Middleware**

* Authentication (`src/security/authenticationMiddleware.ts`)
* Authorization (`src/security/authorizationMiddleware.ts`)

**Segments**

* Articles - contains the *articles* procedures (`segments/articles.json`)
* Audit - contains the *audit* procedure (`segments/audit.json`)

**Services**

Development

* Standalone - loads both segments and both middlewares (`services/standalone.json`)

Production

* Gateway - loads the authentication middleware (`services/gateway.json`)
* Articles - loads the *articles* segment and the authorization middleware (`services/articles.json`)
* Audit - loads the *audit* segment (`services/audit.json`)

## Running the example (development)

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

The ``requests.http`` file contains example requests to call the procedures with and without a token.

## Running the example (production)

Install and build the application like above, and stop the standalone service.

To start Jitar we need three terminal sessions to start the gateway and workers separately. The starting order is of importance.

**Gateway** (terminal 1)

```bash
npm run gateway
```

**Articles segment** (terminal 2)

```bash
npm run worker-articles
```

**Audit segment** (terminal 3)

```bash
npm run worker-audit
```

The requests in the ``requests.http`` file give the same results.

## Using this in a real application

* Replace the fixed tokens (`src/security/users.ts`) by an identity provider that creates and verifies them.
* Make sure that clients can only reach the gateway. The articles worker trusts the user it receives, so anyone who can call it directly can pretend to be any user.
* Keep the trust key secret, because it gives access to everything. Use a different key per environment, and don't store it in the repository. See also the [access protection example](../access-protection/README.md).
* Use HTTPS, so tokens can't be read along the way.
