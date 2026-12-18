
# Jitar | Access Protection example

This example demonstrates how to protect the access to a procedure.

The application is a simple game that generates a random secret that needs to be guessed.
The procedure to guess the secret is public and can be called by anyone.
The procedure to check the secret is protected and can only get called from outside its segment if the caller is trusted.
The procedure to get the secret has been made private to ensure it isn't accessible from outside its segment.

## How it works

Every procedure in a segment gets an access level.

| Procedure | Access | Who can call it |
|---|---|---|
| guessSecret | public | Everyone |
| checkSecret | protected | Only callers with the trust key (401 otherwise) |
| getSecret | private | Only procedures in the same segment (404 for everyone else) |

`guessSecret` (*public* segment) calls `checkSecret` (*protected* segment). In the production setup, this call goes through the gateway to another worker. The worker adds its trust key to the call in the `X-Jitar-Trust-Key` header, so it's allowed.

All services use the same trust key, from the `.env` file. In a real application, keep it secret: use a different key per environment, and don't store it in the repository.

## Project setup

**Functions**

* guessSecret (`src/web/guessSecret.ts`)
* checkSecret (`src/game/checkSecret.ts`)
* getSecret (`src/game/getSecret.ts`)

**Segments**

* Public - contains the *web* procedures (`segments/public.json`)
* Protected - contains the *game* procedures (`segments/protected.json`)

**Services**

For development

* Standalone - loads all segments (`services/standalone.json`)

For production

* Gateway (`services/gateway.json`)
* Public - loads the *public* segment (`services/public.json`)
* Protected - loads the *protected* segment (`services/protected.json`)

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
