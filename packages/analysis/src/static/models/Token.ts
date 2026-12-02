
export default class Token
{
    readonly #type: string;
    readonly #value: string;
    readonly #start: number;
    readonly #end: number;
    readonly #followsNewline: boolean;

    constructor(type: string, value: string, start: number, end: number, followsNewline = false)
    {
        this.#type = type;
        this.#value = value;
        this.#start = start;
        this.#end = end;
        this.#followsNewline = followsNewline;
    }

    get type() { return this.#type; }

    get value() { return this.#value; }

    get start() { return this.#start; }

    get end() { return this.#end; }

    get followsNewline() { return this.#followsNewline; }

    isType(type: string): boolean
    {
        return this.#type === type;
    }

    hasValue(value: string): boolean
    {
        return this.#value === value;
    }

    toString(): string
    {
        return `${this.#value}`;
    }
}
