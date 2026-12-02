
import ItemList from './ItemList';
import type Token from './Token';

export default class TokenList extends ItemList<Token>
{
    readonly #source: string;

    constructor(tokens: Token[], source = '')
    {
        super(tokens);

        this.#source = source;
    }

    get source() { return this.#source; }

    slice(first: Token, last: Token): string
    {
        // Token ends are inclusive
        return this.#source.slice(first.start, last.end + 1);
    }
}
