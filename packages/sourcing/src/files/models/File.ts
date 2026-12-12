
export default class File
{
    readonly #path: string;
    readonly #type: string;
    readonly #content: Buffer | string;

    constructor(path: string, type: string, content: Buffer | string)
    {
        this.#path = path;
        this.#type = type;
        this.#content = content;
    }

    get path() { return this.#path; }

    get type() { return this.#type; }

    get content() { return this.#content; }
}
