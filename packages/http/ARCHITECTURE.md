
# @jitar/http — Architecture

High-level architecture of the http package. For package constraints, see [`AGENTS.md`](./AGENTS.md); for conventions, [`CODING_STANDARDS.md`](../../CODING_STANDARDS.md); for commands, [`package.json`](./package.json).

## Purpose

- The **HTTP transport layer** of the Jitar runtime: everything that crosses the network between Jitar services goes through this package.
- **Server side** — `HttpServer` exposes a Jitar `Server` (from `@jitar/runtime`) as an Express application.
- **Client side** — `HttpRemote` implements the `Remote` interface of `@jitar/services`, so services and clients call other services over HTTP.
- Contains **no Jitar logic**: it translates HTTP ⇄ Jitar requests/responses and leaves the decisions (access, trust keys, routing) to the runtime.

## Trust model

The package is the network edge of Jitar. Applications never see Express requests, responses or headers: they (and their middleware) only work with the Jitar request, response and header models. This package makes sure nothing from the network can compromise Jitar internals or those models.

Trust is decided by the **trust key**: anything that comes with a valid trust key comes from a Jitar service and is trusted. This is the basic model; full trust within a cluster needs mTLS, which is not supported yet.

```mermaid
flowchart LR
    subgraph Untrusted["Untrusted"]
        U1["Requests without a trust key<br/>(public RPC calls, mostly via the proxy)"]
        U2["Every request before the<br/>runtime has checked the key"]
    end
    subgraph Trusted["Trusted"]
        T1["Requests with a valid trust key<br/>(from a Jitar service)"]
        T2["Responses to calls made<br/>with our own trust key"]
    end
    U1 & U2 -->|"HttpServer parses<br/>everything as untrusted"| R["Runtime checks<br/>the trust key"]
    R --> T1
```

- **Trusted: a request with a valid trust key** — it comes from a Jitar service and may do what the key allows: register and manage workers, call protected procedures. It vouches for the **sender, not the data**: a worker adds its own key to every call it forwards, so the arguments can still come from a client further up the chain (for example, a public procedure that passes its input on to a protected one).
- **Trusted by channel: responses to our own calls** — `HttpRemote` sends our trust key to a service we chose, so its response is trusted. The peer does not prove anything back; without TLS, anyone on the network can read the key or answer in the peer's place.
- **Untrusted: everything else** — requests without a trust key, which in practice are the public RPC calls that enter through the proxy.
- **No configured key, no gate** — the trust key only means something once it is configured. Without one, a request without a key counts as trusted, worker registration included.
- **This package parses everything as untrusted** — the runtime checks the trust key after `HttpServer` has parsed the request, so at this point every request looks the same. Validation here is structural: body limits, accepted content types, header shape and path decoding. Access levels and procedure arguments are checked by the runtime.
- **Peer responses are parsed, not validated** — they are trusted by channel, so `HttpRemote` takes the worker id and health from the JSON body as is. Only the content type is checked, because it decides how a file or result is read.
- **Anything that goes out must not leak internals** — no stack traces, internal error messages or trust keys in responses or logs.
- **The HTTP method says nothing about intent** — procedures run over `GET`, `POST` and `OPTIONS`; a `GET` can change data. Nothing here may assume a method is safe or idempotent.

### Endpoints

- **Infrastructure** — worker registration, worker reports, health and file serving. Meant for other Jitar services: the worker routes are guarded by the trust key, but all of them are exposed on the same surface as the public RPC calls.
- **RPC** — procedure execution under `/rpc/`. Public procedures need no trust key; protected ones do.

### Trust key

- The **only gate** Jitar itself has. It is checked by the runtime (`LocalGateway`, `LocalWorker`), not here.
- Travels in the `x-jitar-trust-key` **header** for every worker call (registration, reports and removals) and for RPC calls, never in the body: a `DELETE` has no body, and one place keeps it out of the request arguments.
- The RPC header **travels inward on purpose**: it stays in the Jitar headers, so a gateway forwards it to the worker. Do not strip it.
- Never log it: the application sets it at startup, so it is a secret.

### Jitar headers

- Internal headers (`x-jitar-*`) are part of the wire protocol and are carried into the Jitar model, but a client or peer can set them too. Every value is treated as input: read only known values and never let one select behaviour beyond what the protocol defines.

### Dry runs (OPTIONS and HEAD)

- `OPTIONS` and `HEAD` run the procedure in `RunModes.DRY`: the request passes the same route as a normal run, including the middleware and the access checks for protected and private procedures, and the execution step checks the arguments, but it stops before the procedure is executed.
- `OPTIONS` mainly answers **CORS preflight** requests.
- **The mode travels on**: `HttpRemote.run` sends a dry run as `OPTIONS` (arguments still in the JSON body) and a normal run as `POST`, so a proxy or gateway that forwards a dry run keeps it a dry run at the worker; a `POST` would make the worker execute the procedure.
- `HEAD` answers probes (link checkers, crawlers, `curl -I`): does the procedure exist, may it be called, and are the arguments valid (bad arguments give `400`). It does **not** fully predict the GET response: errors of the procedure itself only show when it runs, and the content type is that of the empty dry run result.

### Form-encoded bodies

- `express.urlencoded` exists so applications can parse **login forms**. JSON is the protocol; form encoding is not meant as a general way to call procedures.
- The parser runs for every route, though, so a form-encoded `POST /rpc/*procedure` calls any public procedure, just like a `GET` with query arguments. Both are requests a browser sends from any site without a preflight, which is why CSRF protection for cookie-based sessions is the application's (see [Cross-site requests](../../documentation/docs/develop/security.md#cross-site-requests)).

### Application concerns

- Authentication, authorization, CSRF protection, rate limiting, trusting `x-forwarded-*` headers and **caching** belong to the application (see the root security boundary). Response headers set by the application through the Jitar model are its own choice.
- Jitar does not cache RPC results by default: they get `Cache-Control: no-cache` (configurable with `rpcCacheControl`), so a browser or proxy never reuses a result without checking it first. A failed result gets `no-store`, so a configured caching value never keeps a failure. An application that wants caching for a procedure sets its own `Cache-Control` header on the response (in middleware), which replaces the default. RPC results get no security policy either: what a result may load or run is the application's choice, so it sets its own `Content-Security-Policy` in middleware when it needs one.
- Health and worker responses are Jitar's own, so Jitar decides their headers: `Cache-Control: no-cache`, so no cache in between serves a stale health or worker id (a worker removal gets none, because a `DELETE` response is never cached).
- File responses are the application's pages, so their headers (content security policy, framing, referrer policy) depend on the application. Jitar sets only a default `Cache-Control: public, max-age=86400` (one day, configurable with `fileCacheControl`), and `no-store` for a failure the server returns as a response (a missing file must not stay missing for a day); file responses pass no middleware, so today only a proxy can set the others: the strategy is still open.
- `Strict-Transport-Security` belongs to whatever terminates TLS, usually the proxy; CORS headers belong to the application (in middleware, answering the `OPTIONS` dry run).

## Context

```mermaid
flowchart LR
    subgraph Consumers
        CLI["@jitar/cli<br/>StartServer command"]
        JIT["jitar<br/>client.ts (browser bundle)"]
    end

    subgraph HTTP["@jitar/http"]
        HSB[HttpServerBuilder]
        HS[HttpServer]
        HRB[HttpRemoteBuilder]
    end

    subgraph Dependencies
        RT["@jitar/runtime<br/>Server, ServerResponse, ContentTypes"]
        SV["@jitar/services<br/>Remote, RemoteBuilder, State, HeaderKeys"]
        EX["@jitar/execution<br/>Request, Response, ErrorConverter, RunModes"]
        ER["@jitar/errors<br/>BadRequest"]
        VA["@jitar/validation<br/>Validator"]
        SO["@jitar/sourcing<br/>File"]
        XP["express + node:http"]
    end

    CLI --> HSB & HRB
    HSB --> HS
    JIT --> HRB
    HS --> RT & EX & VA & ER & XP
    HRB --> SV & EX & SO
```

- **Dependency inversion** — `@jitar/runtime` and `@jitar/services` only know the `RemoteBuilder` / `Remote` interfaces; they never import this package. The CLI wires them together:

```mermaid
flowchart LR
    CLI[StartServer] -->|new| HRB[HttpRemoteBuilder]
    CLI -->|"new ServerBuilder(remoteBuilder)"| SB[ServerBuilder]
    SB -->|"build(configuration, url, sourcing)"| S[Server]
    CLI -->|"new HttpServerBuilder()"| HSB[HttpServerBuilder]
    HSB -->|"build(server, configuration)"| HS[HttpServer]
    SB -.->|"remoteBuilder.build(url)"| HR[HttpRemote]
```

- **Public surface** — only `HttpServer`, `HttpServerBuilder`, `HttpRemoteBuilder` and the `HttpConfiguration` type leave the package (`src/index.ts`). `HttpServerBuilder` only creates the `HttpServer` (`build(server, configuration)`), so the CLI can receive it in its constructor and tests can replace it. `HttpRemote`, `FetchHttpClient`, errors and definitions stay internal.
- **Two runtimes** — `HttpRemoteBuilder`/`HttpRemote` run in Node.js **and** the browser (via `jitar/client`); `HttpServer` is Node.js only.

## Package structure

```mermaid
flowchart TB
    subgraph Entry["Entry points (src/*.ts)"]
        HSB[HttpServerBuilder]
        HS[HttpServer]
        HRB[HttpRemoteBuilder]
    end

    subgraph Client["Client side"]
        HR[HttpRemote]
        HC{{"HttpClient<br/>interfaces/"}}
        FHC[FetchHttpClient]
    end

    subgraph Shared["Shared"]
        DEF["definitions/<br/>Defaults, HeaderKeys, HeaderValues,<br/>IgnoredHeaderKeys, MessageHeaderKeys, StatusCodes"]
        ERR["errors/<br/>one class per failure"]
        TYP["types/<br/>HttpConfiguration"]
    end

    HRB --> HR --> HC
    FHC -.implements.-> HC
    HRB --> FHC
    HSB --> HS
    HS --> TYP
    HS & HR --> DEF & ERR
```

| Folder | Responsibility |
| --- | --- |
| `src/*.ts` | The classes: server, server builder, remote, remote builder and the default HTTP client |
| `src/interfaces/` | `HttpClient` — the seam between `HttpRemote` and the actual HTTP implementation |
| `src/types/` | `HttpConfiguration` (port, body limit, proxied, file and RPC cache control) |
| `src/definitions/` | `as const` constant objects: defaults, header keys/values, ignored and message headers, HTTP-only status codes |
| `src/errors/` | One error class per failure; client errors extend `BadRequest` |

- **Flat layout** — the package is small; no feature folders. Tests mirror the two main classes (`HttpRemote.spec.ts`, `HttpServer.spec.ts`).
- **Shared wire contract** — `HttpServer` and `HttpRemote` share `definitions/` (header names, content type handling), so both ends speak the same protocol.

## HTTP protocol

```mermaid
flowchart LR
    subgraph Remote["HttpRemote (client)"]
        R1["run(request)"]
        R2["provide(filename)"]
        R3["isHealthy() / getHealth()"]
        R4["addWorker / reportWorker / removeWorker"]
    end

    subgraph Server["HttpServer (Express routes)"]
        S1["POST /rpc/*procedure<br/>(also GET,<br/>OPTIONS and HEAD = dry run)"]
        S2["fallback: GET /&lt;path&gt;"]
        S3["GET /health/status<br/>GET /health"]
        S4["POST /workers<br/>POST /workers/:id/report<br/>DELETE /workers/:id"]
    end

    R1 --> S1
    R2 --> S2
    R3 --> S3
    R4 --> S4
```

| Route | Server call | Notes |
| --- | --- | --- |
| `GET/HEAD/POST/OPTIONS /rpc/*procedure` | `server.run` | Args from query (GET/HEAD) or body (POST/OPTIONS); `OPTIONS` and `HEAD` → `RunModes.DRY` |
| `GET /health`, `GET /health/status` | `server.getHealth` / `isHealthy` | |
| `POST /workers` | `server.addWorker` | Trust key in `x-jitar-trust-key` |
| `POST /workers/:id/report`, `DELETE /workers/:id` | `server.reportWorker` / `removeWorker` | Trust key in `x-jitar-trust-key` |
| any other request | `server.provide` | File serving; malformed percent-encoding → `InvalidPath` (400); decoded only here; asset list and root containment guarded downstream |

- **Jitar headers** — `x-jitar-procedure-version` (request), `x-jitar-content-type` (RPC responses only), `x-jitar-trust-key` (worker calls; name owned by `@jitar/services`).
- **Path encoding** — fqn and filenames are encoded **per path segment** on the client, so slashes keep their meaning; the server decodes them again. The worker id goes into the URL as is: the gateway generates it as a UUID.

## Flows

### Procedure call (remote → server)

```mermaid
sequenceDiagram
    participant C as Caller (Gateway / Client)
    participant HR as HttpRemote
    participant HC as HttpClient
    participant HS as HttpServer
    participant S as Jitar Server

    C->>HR: run(Request)
    HR->>HC: POST /rpc/<fqn> (OPTIONS for a dry run)<br/>JSON args + headers + version
    HC->>HS: HTTP
    HS->>HS: extract fqn, version, args, headers<br/>(drop IgnoredHeaderKeys)
    HS->>S: run({ fqn, version, args, headers, mode })
    S-->>HS: ServerResponse
    HS->>HS: transformResponse<br/>(status, content type, result)
    HS-->>HC: HTTP response + x-jitar-content-type
    HC-->>HR: fetch Response
    HR->>HR: getResponseResult (restore type)<br/>drop message and content type headers
    HR-->>C: Response(status, result, headers)
```

- `run` **never throws** on an error status; the status travels back in the `Response` (it calls the `HttpClient` directly). All other remote calls go through `#callRemote`, which throws via `ErrorConverter.fromStatus`.
- Redirects are not followed (`redirect: 'manual'`); see the design decisions for the browser limitation.

### Server lifecycle

```mermaid
stateDiagram-v2
    [*] --> Created
    Created --> Starting: start()
    Starting --> Starting: start() again<br/>(returns same pending promise)
    Starting --> Running: server.start() + listen ok
    Starting --> Created: failure<br/>rollback server.stop()<br/>throw StartingHttpServerFailed
    Running --> Running: start() again is a no-op
    Created --> Stopping: stop()
    Starting --> Stopping: stop()<br/>waits for pending start first
    Running --> Stopping: stop()
    Stopping --> Stopped: close listener, then server.stop()
    Stopped --> [*]
    note right of Stopping
        stop() again returns the same promise
        start() rejects with RestartingHttpServerNotSupported
    end note
```

- **Start order**: Jitar `Server` first, then the HTTP listener. **Stop order**: reverse.
- **One-shot**, like the lifecycle of the Jitar `Server`: the first `stop()` is final. It is memoized for good (`#stopping`), so every later `stop()` gets the same promise, and `start()` rejects with `RestartingHttpServerNotSupported` from then on without binding a listener or touching the server. Otherwise a start while the listener drains would bind a new listener in front of a server that is about to stop. A start after a failed start is left to the `Server`, which refuses it as well.
- **Pending start** is memoized (`#pendingStart`), so a stop during startup (for example Ctrl+C) waits instead of racing.
- Failures are wrapped in `StartingHttpServerFailed` / `StoppingHttpServerFailed` with the original error as `cause`.

## Key patterns

### Adapter

```mermaid
flowchart LR
    subgraph In["Inbound adapter"]
        EXP["Express Request"] -->|extract*| JR["Jitar request object"] --> SRV[Server]
        SRV --> SR[ServerResponse] -->|transform*| ER["Express Response"]
    end
    subgraph Out["Outbound adapter"]
        RQ["Jitar Request"] --> HRM[HttpRemote] -->|fetch| W[(remote service)]
        W --> HRM --> RS["Jitar Response"]
    end
```

- `HttpServer` adapts Express → `Server`; `HttpRemote` adapts `Remote` → HTTP. Each private method does one step: `#extract…` (input), `#transform…` (output), `#create…` (build headers/objects).
- Handlers stay thin: extract → (validate) → delegate to `Server` → set the default headers of the route → transform.

### Builder + injectable client

```mermaid
classDiagram
    class RemoteBuilder {
        <<interface>>
        build(url) Remote
    }
    class Remote {
        <<interface>>
    }
    class HttpClient {
        <<interface>>
        execute(url, options) Promise~Response~
    }
    class HttpRemoteBuilder {
        -httpClient: HttpClient
        build(url) Remote
    }
    class HttpRemote {
        -url
        -httpClient: HttpClient
    }
    class FetchHttpClient

    RemoteBuilder <|.. HttpRemoteBuilder
    Remote <|.. HttpRemote
    HttpClient <|.. FetchHttpClient
    HttpRemoteBuilder ..> HttpRemote : creates
    HttpRemoteBuilder o-- HttpClient
    HttpRemote o-- HttpClient
```

- `HttpRemoteBuilder` defaults to `FetchHttpClient`; one client instance is shared by all remotes it builds.
- The `HttpClient` seam lets tests inject `TestHttpClient` (canned responses per URL) instead of real network calls.

### Content type round trip

Primitive results cannot be sent as their own content type, so the original type travels in a Jitar header.

```mermaid
flowchart LR
    A["ServerResponse<br/>contentType: boolean<br/>result: true"] --> B["HttpServer<br/>content-type: text/plain<br/>x-jitar-content-type: boolean<br/>body: 'true'"] --> C["HttpRemote<br/>reads x-jitar-content-type<br/>(fallback content-type)"] --> D["result: true"]
```

- Server: `boolean`, `number`, `undefined`, `null` → `text/plain`; numbers/booleans stringified. Only RPC results get `x-jitar-content-type` (`#run` passes `serialized` to `#transformResponse`); health, worker and file responses carry only `content-type`, which the client falls back to. An error response never carries it: `#handleError` removes one set before the error, so the client reads its body as text.
- Client: `undefined` / `null` / `json` / `boolean` / `number` restored by matching the media type of the header exactly against `ContentTypes` (parameters like a charset are ignored); anything else, look-alikes such as `application/nullable+json` included, is text.
- `302 Found` is sent whenever the `ServerResponse` carries a `location` header.

### Validation at the boundary

- The add and report worker routes validate their input with `Validator` (`@jitar/validation`) schemas; failure → `InvalidWorkerRequest` (extends `BadRequest`, 400) listing every validation message. The remove route has nothing to validate: the route only matches a non-empty id, and the trust key is read with `request.get` as a single string.
- `HttpRemote` parses peer responses without validating them (see the trust model); `addWorker` returns the `id` of the JSON body and `getHealth` turns the JSON body into a map. Only the content type is checked:
  - `provide` accepts only a well-formed media type; a missing or invalid one becomes `application/octet-stream`, so a browser downloads the file instead of interpreting it.
  - `run` matches the result type exactly (see the content type round trip).
- **File paths** — `HttpServer` is the only place that decodes a filename (malformed percent-encoding → `InvalidPath`); the repository, `FileManager` and the file system use it as is, so it is decoded exactly once. The guards are downstream: the repository only serves files from its asset list, and `FileManager` in `@jitar/sourcing` keeps every path inside the root folder (no `..`, no absolute paths).

### Error handling

```mermaid
flowchart TD
    H["Route handler<br/>(returns its promise)"] -->|throws / rejects| EH["#handleError<br/>(registered last)"]
    BP["Body parsers / Express"] -->|error with .status| EH
    EH --> Q1{headers already sent?}
    Q1 -- yes --> N["next(error)<br/>Express ends connection"]
    Q1 -- no --> Q2{error has .status?}
    Q2 -- yes --> S1[use error.status]
    Q2 -- no --> S2["ErrorConverter.toStatus<br/>(BadRequest → 400, unknown → 500)"]
    S1 & S2 --> Q3{"Jitar client error<br/>(no .status, &lt; 500)?"}
    Q3 -- yes --> M1[send error.message]
    Q3 -- no --> M2["send STATUS_CODES text<br/>(hide internals)"]
    M1 & M2 --> P["always text/plain"]
```

- **Throw, don't respond** — handlers never write error responses; one central error handler does.
- **No unhandled rejections** — every handler returns its promise, so Express 5 forwards rejections (an unhandled rejection would end the Node.js process).
- **No information leaks** — only messages of Jitar client errors (< 500) reach the client; everything else gets the standard status text. `text/plain` prevents HTML injection from echoed input.
- **Error classes** — one class per failure, co-located in `errors/`; client errors extend `BadRequest` so `ErrorConverter` maps them to 400; lifecycle errors wrap with `{ cause }`.

### Header hygiene

- **Inbound** — request headers (lower-cased by Node.js) are forwarded to the `Server` (and possibly a remote worker), except `IgnoredHeaderKeys` (hop-by-hop headers, `content-length`, `accept-encoding`, `user-agent`), which would break `fetch` when forwarded, and `content-encoding`, because the body parser has already decoded the body. `host` is kept on purpose.
- **Proxy awareness** — `proxied: true` (default) trusts the proxy's `x-forwarded-*` headers; `proxied: false` sets them from the socket. Trusting them is the application's responsibility (see the root security boundary).
- **Peer responses** — `HttpRemote.run` drops the `MessageHeaderKeys` (hop-by-hop headers, `content-length`, `content-encoding`) and the content types (`content-type`, `x-jitar-content-type`) of a peer response: they describe the message between the services, not the result. Everything else (`location`, `set-cookie`, `cache-control`, application headers) is part of the result and travels on.
- **Outbound** — every response gets `X-Content-Type-Options: nosniff` (body parser errors included); `X-Powered-By` is disabled. Each handler then sets the defaults of its route:

| Response | `Content-Security-Policy` | `Cache-Control` |
| --- | --- | --- |
| health, add and report worker | `default-src 'none'; frame-ancestors 'none'` | `no-cache` |
| remove worker | `default-src 'none'; frame-ancestors 'none'` | — |
| errors | `default-src 'none'; frame-ancestors 'none'` | `no-store` (replaces one set before the error) |
| RPC results | — (application) | `rpcCacheControl` (`no-cache`) |
| files | — (application) | `fileCacheControl` (`public, max-age=86400`) |
| failed RPC results and files (status 400 or higher) | — (application) | `no-store` |

- The configured `fileCacheControl` and `rpcCacheControl` come from the developer, so they are trusted, but the constructor still checks them with `validateHeaderValue` (`node:http`): an invalid value fails at startup with `ERR_INVALID_CHAR`, instead of a 500 on every request that sets it, which `#handleError` would not explain.
- The infrastructure policy (`HeaderValues.INFRA_SECURITY_POLICY`) is for responses a browser never renders: nothing in them may load or run, and no site may frame them. RPC results and files get none (see the application concerns).
- `#transformResponse` sets the headers of the `ServerResponse` **after** the defaults, so one with the same name replaces them, and the status, `content-type` and `x-jitar-content-type` **after** those, so the application cannot change how the result is framed. It never sets a `MessageHeaderKeys` header from a `ServerResponse` (compared case-insensitively), so neither a peer nor application middleware can break the framing; every other header the application sets is its own choice.
- **Known limitation: one value per header** — the Jitar header model is a `Map<string, string>`, so a peer response with several `set-cookie` headers keeps only the last one.

## Design decisions

- **Transport only** — security decisions (trust keys, access levels) live in the runtime; this package only carries the values and guards its own surface (error details, path decoding, body limits, HEAD as a dry run).
- **Interfaces from `@jitar/services`** — the runtime stays transport-agnostic; another transport could replace this package by implementing `RemoteBuilder` / `Remote`.
- **Pluggable `HttpClient`** — keeps `HttpRemote` free of `fetch` and testable without a network.
- **Conservative defaults** — port `3000`, body limit 200 KB, `proxied: true`, files cached for one day, RPC results `no-cache` (`definitions/Defaults.ts`).
- **Dry runs over `OPTIONS` and `HEAD`** — both map to `RunModes.DRY`: `OPTIONS` mainly to answer CORS preflight requests, `HEAD` to answer probes without running the procedure (see the trust model). `HEAD` is registered before `GET`, so Express never routes it to the GET handler; its status predicts that of a GET only up to the argument check, and its headers not at all.
- **Known limitation: redirects in browsers** — `run` uses `redirect: 'manual'`; browsers return an opaque redirect (status `0`, no headers), so a redirecting procedure called via `jitar/client` cannot expose its `location`.
- **Known limitation: `provide` is server-only** — it uses `Buffer` (from the `File` model of `@jitar/sourcing`), which browsers lack. Only server-side proxies call it.
