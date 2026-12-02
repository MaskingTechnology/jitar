
import { ESBlock, ESExpression } from '../../model';

import { Divider } from '../definitions/Divider';
import { Group } from '../definitions/Group';
import { List } from '../definitions/List';
import { Scope } from '../definitions/Scope';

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
        const last = tokenList.skipCollection(Scope.OPEN, Scope.CLOSE);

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
                if (token.hasValue(Divider.TERMINATOR))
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
        if (token.hasValue(List.OPEN))
        {
            return { openId: List.OPEN, closeId: List.CLOSE };
        }
        else if (token.hasValue(Group.OPEN))
        {
            return { openId: Group.OPEN, closeId: Group.CLOSE };
        }
        else if (token.hasValue(Scope.OPEN))
        {
            return { openId: Scope.OPEN, closeId: Scope.CLOSE };
        }

        return undefined;
    }
}
