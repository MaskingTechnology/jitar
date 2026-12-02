
import { ESBlock, ESExpression } from '../../model';

import Dividers from '../definitions/Dividers';
import Groups from '../definitions/Groups';
import Lists from '../definitions/Lists';
import Scopes from '../definitions/Scopes';

import type Token from '../models/Token';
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

    parseExpression(tokenList: TokenList): ESExpression
    {
        const classifier = this.#context.classifier;
        const first = tokenList.current;

        let last = first;
        let token = first;

        while (tokenList.notAtEnd())
        {
            const collection = this.#getCollection(token);

            if (collection !== undefined)
            {
                last = tokenList.skipCollection(collection.openId, collection.closeId);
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

    #getCollection(token: Token): { openId: string, closeId: string } | undefined
    {
        if (token.hasValue(Lists.OPEN))
        {
            return { openId: Lists.OPEN, closeId: Lists.CLOSE };
        }
        else if (token.hasValue(Groups.OPEN))
        {
            return { openId: Groups.OPEN, closeId: Groups.CLOSE };
        }
        else if (token.hasValue(Scopes.OPEN))
        {
            return { openId: Scopes.OPEN, closeId: Scopes.CLOSE };
        }

        return undefined;
    }
}
