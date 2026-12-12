
import ExpectedToken from '../errors/ExpectedToken';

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

    get endPosition()
    {
        // The position directly after the last token
        const last = this.get(this.size - 1);

        return last !== undefined ? last.end + 1 : 0;
    }

    currentHasValue(value: string): boolean
    {
        // Safe at the end of the list, where there is no current token
        return this.current?.hasValue(value) === true;
    }

    nextHasValue(value: string): boolean
    {
        // Safe at the end of the list, where there is no next token
        return this.next?.hasValue(value) === true;
    }

    expect(value: string): Token
    {
        // Gives the current token when it has the expected value, without reading it away

        const token = this.current;

        if (token === undefined)
        {
            throw new ExpectedToken(value, this.endPosition);
        }

        if (token.hasValue(value) === false)
        {
            throw new ExpectedToken(value, token.start);
        }

        return token;
    }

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
