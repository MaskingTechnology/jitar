
class Parent
{
    id: number;

    constructor(id: number)
    {
        this.id = id;
    }

    speak(): string
    {
        return 'Hello';
    }
}

class Child extends Parent
{
    #firstName: string; // No getter and setter
    #lastName: string; // No getter and setter
    #age: number; // No setter
    #state: string; // No getter

    constructor(id: number, firstName: string, lastName: string, age: number)
    {
        super(id);

        this.#firstName = firstName;
        this.#lastName = lastName;
        this.#age = age;
        this.#state = 'Ottawa';
    }

    get fullName() { return `${this.#firstName} ${this.#lastName}`; }

    get age() { return this.#age; }

    set state(state: string) { this.#state = state; }

    toString(): string
    {
        return `${this.fullName} is ${this.#age} years old and lives in ${this.#state}`;
    }
}

// Custom class with function declaration parent
class CustomError extends Error
{
    #additional: string;

    constructor(message: string, additional: string)
    {
        super(message);

        this.#additional = additional;
    }

    get additional() { return this.#additional; }
}

// Classes without a constructor, inheriting the constructor of Parent
class Inheriting extends Parent
{
    walk(): string
    {
        return 'walking';
    }
}

class InheritingDeep extends Inheriting
{
    run(): string
    {
        return 'running';
    }
}

// Function based class with accessors and methods defined in different shapes
function Legacy(this: { name: string }, name: string)
{
    this.name = name;
}

Object.defineProperty(Legacy.prototype, 'upper', {
    get: function () { return this.name?.toUpperCase(); },
    set: function (value: string) { this.name = value; }
});

Object.defineProperty(Legacy.prototype, 'lower', Object.getOwnPropertyDescriptor({ get lower() { return 'lower'; } }, 'lower')!);

Legacy.prototype.greet = function () { return `Hello ${this.name}`; };

Legacy.prototype.load = async function () { return this.name; };

// Function based class whose constructor requires an argument
function Guarded(this: { id: number }, id: number)
{
    if (id === undefined)
    {
        throw new Error('An id is required');
    }

    this.id = id;
}

// Function without a prototype chain, so it has no parent class
function Orphan(): void { }

Object.setPrototypeOf(Orphan, null);

// Class without a constructor, so it can be created without arguments
class Empty
{
    value = 'empty';
}

export const CLASSES =
{
    PARENT: Parent,
    CHILD: Child,
    CUSTOM_ERROR: CustomError,
    LEGACY: Legacy,
    GUARDED: Guarded,
    ORPHAN: Orphan,
    INHERITING: Inheriting,
    INHERITING_DEEP: InheritingDeep,
    EMPTY: Empty
};
