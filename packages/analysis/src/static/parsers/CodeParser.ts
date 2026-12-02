
import { ESBlock, ESExpression } from '../../model';

import { getCollection } from '../definitions/Collections';
import Dividers from '../definitions/Dividers';
import Scopes from '../definitions/Scopes';

import type TokenList from '../models/TokenList';

import type ParserContext from './ParserContext';

export default class CodeParser
{
    // Opaque code is taken from the source as is, so it keeps its exact meaning, formatting and comments

    readonly #context: ParserContext;

    constructor(context: ParserContext)
    {
        this.#context = context;
    }

    parseBlock(tokenList: TokenList): ESBlock
    {
        const first = tokenList.current;
        const last = tokenList.skipCollection(Scopes.OPEN, Scopes.CLOSE);

        const code = tokenList.slice(first, last);

        return new ESBlock(code);
    }

    parseExpression(tokenList: TokenList, first = tokenList.current): ESExpression
    {
        // The first token can be before the current one, when it's already read away (e.g. the import keyword)

        const classifier = this.#context.classifier;

        let last = first;
        let token = tokenList.current;

        while (tokenList.notAtEnd())
        {
            const collection = getCollection(token.value);

            if (collection !== undefined)
            {
                last = tokenList.skipCollection(collection.OPEN, collection.CLOSE);
            }
            else
            {
                last = token;

                tokenList.step();
            }

            token = tokenList.current;

            if (token === undefined)
            {
                break;
            }

            if (classifier.isEndOfExpression(token))
            {
                if (token.hasValue(Dividers.TERMINATOR))
                {
                    tokenList.step(); // Read away the terminator
                }

                break;
            }
        }

        const code = tokenList.slice(first, last);

        return new ESExpression(code);
    }
}
