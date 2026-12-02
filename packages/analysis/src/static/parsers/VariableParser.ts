
import { ESVariable } from '../../model';
import type { VariableKind } from '../../model';

import Dividers from '../definitions/Dividers';
import TokenTypes from '../definitions/TokenTypes';

import Token from '../models/Token';
import type TokenList from '../models/TokenList';

import type ParserContext from './ParserContext';

export default class VariableParser
{
    readonly #context: ParserContext;

    constructor(context: ParserContext)
    {
        this.#context = context;
    }

    parse(tokenList: TokenList, kind: VariableKind): ESVariable
    {
        // Starts after the var, let or const keyword

        const bindings = this.#context.bindings;

        const binding = bindings.parseBinding(tokenList);
        const initializer = bindings.parseInitializer(tokenList);

        if (tokenList.notAtEnd() && tokenList.current.hasValue(Dividers.SEPARATOR))
        {
            // Every declarator becomes its own declaration of the same kind (let a, b => let a; let b)
            tokenList.step(); // Read away the comma
            tokenList.insert(new Token(TokenTypes.KEYWORD, kind, 0, 0));
        }

        return new ESVariable(kind, binding, initializer);
    }

    peekIdentifiers(tokenList: TokenList): string[]
    {
        // Reads the identifiers of all declarators without changing the token list (unlike parse),
        // so the declaration can be parsed normally afterwards.

        return tokenList.peek(() =>
        {
            const bindings = this.#context.bindings;
            const identifiers: string[] = [];

            while (tokenList.notAtEnd())
            {
                const binding = bindings.parseBinding(tokenList);

                identifiers.push(...binding.identifiers);

                bindings.parseInitializer(tokenList);

                if (tokenList.notAtEnd() && tokenList.current.hasValue(Dividers.SEPARATOR))
                {
                    tokenList.step(); // Read away the separator

                    continue;
                }

                break;
            }

            return identifiers;
        });
    }
}
