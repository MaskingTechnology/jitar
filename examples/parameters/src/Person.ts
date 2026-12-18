
export default class Person
{
    readonly #name: string;
    readonly #age: number;

    constructor(name: string, age: number)
    {
        this.#name = name;
        this.#age = age;
    }

    get name() { return this.#name; }

    get age() { return this.#age; }
}
