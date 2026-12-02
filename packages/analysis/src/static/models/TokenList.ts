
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

    skipCollection(openId: string, closeId: string): Token
    {
        // Reads away the collection including its nested collections of the same kind,
        // and returns its last token (the close, or the last token when the code ends early).

        let last = this.current;
        let depth = 0;

        while (this.notAtEnd())
        {
            const token = this.current;

            last = token;

            this.step();

            if (token.hasValue(openId))
            {
                depth++;
            }
            else if (token.hasValue(closeId))
            {
                depth--;

                if (depth === 0)
                {
                    break;
                }
            }
        }

        return last;
    }

    peekAfterCollection(openId: string, closeId: string): Token | undefined
    {
        // Gives the token after the collection without moving the position

        return this.peek(() =>
        {
            this.skipCollection(openId, closeId);

            return this.current;
        });
    }
}
