
import Dividers from '../definitions/Dividers';
import Keywords from '../definitions/Keywords';
import Scopes from '../definitions/Scopes';

import ExpectedKeyword from '../errors/ExpectedKeyword';

import type TokenList from '../models/TokenList';

export default class SpecifierParser
{
    // Shared by imports and exports

    parseList<T>(tokenList: TokenList, createSpecifier: (name: string, alias: string) => T): T[]
    {
        // Parses { name, name as alias }. Without an alias, the name is used for both.

        const specifiers = [];

        let token = tokenList.step(); // Read away the scope open

        while (tokenList.notAtEnd())
        {
            if (token.hasValue(Scopes.CLOSE))
            {
                tokenList.step(); // Read away the scope close

                break;
            }

            if (token.hasValue(Dividers.SEPARATOR))
            {
                token = tokenList.step(); // Read away the separator

                continue;
            }

            const name = token.value;
            let alias = name;

            if (tokenList.next.hasValue(Keywords.AS))
            {
                token = tokenList.step(2); // Read away the name and the AS keyword
                alias = token.value;
            }

            specifiers.push(createSpecifier(name, alias));

            token = tokenList.step();
        }

        return specifiers;
    }

    parseNamespaceName(tokenList: TokenList): string
    {
        // Parses * as name

        let token = tokenList.step(); // Read away the * operator

        if (token.hasValue(Keywords.AS) === false)
        {
            throw new ExpectedKeyword(Keywords.AS, token.start);
        }

        token = tokenList.step(); // Read away the AS keyword

        const name = token.value;

        tokenList.step(); // Read away the name

        return name;
    }

    parseSource(tokenList: TokenList): string
    {
        // Parses from 'source'

        let token = tokenList.current;

        if (token.hasValue(Keywords.FROM) === false)
        {
            throw new ExpectedKeyword(Keywords.FROM, token.start);
        }

        token = tokenList.step(); // Read away the FROM keyword

        const from = this.parseFrom(token.value);

        tokenList.step(); // Read away the source

        return from;
    }

    parseFrom(from: string): string
    {
        // Removes the quotes

        return from.slice(1, -1);
    }
}
