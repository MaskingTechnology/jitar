
# Jitar | Parameters example

This example demonstrates which kinds of parameters a procedure can have, and how to provide their values using the RPC API.

The application greets people in different ways, each with a different kind of parameter.

## How it works

Jitar reads the parameters of a procedure when the application is built. An RPC request provides the value of each parameter by its name, in the query string (GET) or in a JSON body (POST).

| Kind | Procedure | Provide the values as |
|---|---|---|
| Optional | `greet(name = 'World')` | `name`, or leave it out |
| Rest | `greetAll(greeting, ...names)` | `greeting` and `...names` (an array, so POST only) |
| Destructured object | `greetNeighbor({ street, city = 'Rome' })` | `street` and `city` |
| Destructured array | `greetWinners([first, second])` | `first` and `second` |
| Nested destructured object | `greetResident({ name, address: { street, city = 'Rome' } })` | `name`, `street` and `city` |
| Class | `greetPerson(person)` | A serialized `person` (see below) |

The variables of destructured parameters are provided at the top level, also when the destructuring is nested. Their property names must therefore be unique over all levels: a procedure like `greet({ home: { city }, work: { city: workCity } })` can't be called, because both variables are provided as `city`.

A missing value for a required parameter, or a value for an unknown parameter, is rejected with a 400 status code.

### Class parameters

A class instance is sent in its serialized form, with the `x-jitar-data-encoding: serialized` header. Jitar then constructs a real instance, with the constructor arguments in the order of the constructor parameters. The class must be in a segment, so Jitar can find it by its key (`Person`).

Without this header the value stays a plain object. It looks the same, but it isn't an instance of the class, so its methods and `instanceof` checks won't work.

The serialized form is only needed for requests from outside. When a procedure calls another procedure, Jitar serializes the values by itself, also when the procedure runs on another worker.

## Project setup

**Functions**

* greet (`src/greet.ts`)
* greetAll (`src/greetAll.ts`)
* greetNeighbor (`src/greetNeighbor.ts`)
* greetWinners (`src/greetWinners.ts`)
* greetResident (`src/greetResident.ts`)
* greetPerson (`src/greetPerson.ts`)

**Data models**

* Address (`src/Address.ts`)
* Person (`src/Person.ts`)
* Resident (`src/Resident.ts`)

**Segments**

* Default - contains all procedures and the *Person* class (`segments/default.json`)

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

The ``requests.http`` file contains example requests for each kind of parameter.
