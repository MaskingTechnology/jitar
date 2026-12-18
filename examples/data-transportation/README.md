
# Jitar | Data Transportation example

This example demonstrates how data is transported between segments.

The application simulates a helpdesk where a person can register for an account.
It contains a registration process that creates and transports a data object.

## How it works

When a procedure calls a procedure in another segment, the arguments and the result are serialized. Jitar's serializer supports custom classes, like the *Account* class, and built-in types like `Date`, `Set` and `Map`. They arrive with their own type.

Without the serializer, an RPC request gets the result as JSON. A class instance with private fields then becomes an empty object, and so do a `Set` and a `Map`. Add the `X-Jitar-Data-Encoding: serialized` header to get the full description instead.

## Project setup

**Functions**

* createAccount (`src/account/createAccount.ts`)
* getStatistics (`src/account/getStatistics.ts`)
* register (`src/helpdesk/register.ts`)
* showStatistics (`src/helpdesk/showStatistics.ts`)

**Data models**

* Account (`src/account/Account.ts`)
* Statistics (`src/account/Statistics.ts`)
* Registration (`src/helpdesk/Registration.ts`)

**Segments**

* Account - contains the *account* procedures (`segments/account.json`)
* Helpdesk - contains the *helpdesk* procedures (`segments/helpdesk.json`)

**Services**

For development

* Standalone - loads all segments (`services/standalone.json`)

For production

* Gateway (`services/gateway.json`)
* Account - loads the *account* segment (`services/account.json`)
* Helpdesk - loads the *helpdesk* segment (`services/helpdesk.json`)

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

**Account segment** (terminal 2)

```bash
npm run worker-account
```

**Helpdesk segment** (terminal 3)

```bash
npm run worker-helpdesk
```

The ``requests.http`` file contains example requests to call the procedures. Note that the Account object is created on the *account* segment.
