
# Jitar | Cluster example

This example demonstrates how to run a web application on a cluster with all of Jitar's services.

The application is a small shop with a web page that shows the products and calculates the total price of an order.
The page is plain HTML and JavaScript to keep the focus on the services.

## How it works

The browser only talks to the proxy, that forwards each request to the right service.

```mermaid
flowchart LR
    Browser --> Proxy
    Proxy -- files --> Repository
    Proxy -- procedures --> Gateway
    Gateway --> Catalog[Catalog worker]
    Gateway --> Orders[Orders worker]
    Orders -- getProduct --> Gateway
```

* The **repository** serves the files of the web page. Only files that are whitelisted in its `assets` can be requested.
* The **gateway** forwards procedure calls to a worker that provides the procedure.
* The **workers** run the procedures.
* The **proxy** is the single point of access. The page and the procedures share the same address, so the browser doesn't need CORS.

For development, the *standalone* service combines the repository and a worker in a single service. The application code is the same in both cases.

## Project setup

**Functions**

* getProducts (`src/catalog/getProducts.ts`)
* getProduct (`src/catalog/getProduct.ts`)
* calculateTotal (`src/orders/calculateTotal.ts`)

**Data models**

* Product (`src/catalog/Product.ts`)
* ProductNotFound - error that is shared by both segments (`src/catalog/ProductNotFound.ts`)

**Web page**

* Page (`src/app/index.html`)
* Assets (`src/app/assets`)
* Notes - not whitelisted, so it can't be requested (`src/app/notes.txt`)

**Segments**

* Catalog - contains the *catalog* procedures (`segments/catalog.json`)
* Orders - contains the *orders* procedures (`segments/orders.json`)

**Services**

Development

* Standalone - serves the web page and loads both segments (`services/standalone.json`)

Production

* Proxy (`services/proxy.json`)
* Repository - serves the web page (`services/repository.json`)
* Gateway (`services/gateway.json`)
* Catalog - loads the *catalog* segment (`services/catalog.json`)
* Orders - loads the *orders* segment (`services/orders.json`)

## Running the example (development)

1\. Install Jitar by running the following command from the root directory of the example.

```bash
npm install
```

2\. Next, build the application by running the following command. Jitar only builds the modules, so this also copies the web page to the `dist` folder.

```bash
npm run build
```

3\. Then start Jitar with the following command from the same directory.

```bash
npm run standalone
```

Open http://localhost:3000 in a browser to use the application.

## Running the example (production)

Install and build the application like above, and stop the standalone service.

To start Jitar we need five terminal sessions to start the services separately. The starting order is of importance.

**Repository** (terminal 1)

```bash
npm run repository
```

**Gateway** (terminal 2)

```bash
npm run gateway
```

**Catalog segment** (terminal 3)

```bash
npm run worker-catalog
```

**Orders segment** (terminal 4)

```bash
npm run worker-orders
```

**Proxy** (terminal 5)

```bash
npm run proxy
```

The application is available at the same address: http://localhost:3000.

The ``requests.http`` file contains example requests to get the files and call the procedures.

**Note:** In a real cluster only the proxy should be accessible from the outside. Also configure a trust key on the gateway and workers, so only your own workers can register. See the [access protection example](../access-protection/README.md).
