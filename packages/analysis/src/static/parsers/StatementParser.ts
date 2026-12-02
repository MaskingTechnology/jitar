
import type { ESStatement } from '../../model';

import { isDivider } from '../definitions/Divider';
import { Group } from '../definitions/Group';
import { Keyword, isContextualKeyword, isNotRootKeyword } from '../definitions/Keyword';
import { List } from '../definitions/List';
import { Operator } from '../definitions/Operator';
import { Scope } from '../definitions/Scope';
import { TokenType } from '../definitions/TokenType';

import UnexpectedKeyword from '../errors/UnexpectedKeyword';
import UnexpectedToken from '../errors/UnexpectedToken';

import type TokenList from '../models/TokenList';

import type ParserContext from './ParserContext';

export default class StatementParser
{
    readonly #context: ParserContext;

    constructor(context: ParserContext)
    {
        this.#context = context;
    }

    parseAll(tokenList: TokenList): ESStatement[]
    {
        const statements: ESStatement[] = [];

        while (tokenList.notAtEnd())
        {
            const statement = this.parseNext(tokenList);

            if (statement === undefined)
            {
                continue;
            }

            statements.push(statement);
        }

        return statements;
    }

    parseNext(tokenList: TokenList, isAsync = false): ESStatement | undefined
    {
        const { classifier, code, functions } = this.#context;
        const token = tokenList.current;

        if (classifier.isValue(token))
        {
            return code.parseExpression(tokenList);
        }
        else if (token.isType(TokenType.IDENTIFIER))
        {
            const next = tokenList.next;

            if (next?.hasValue(Operator.ARROW))
            {
                return functions.parseArrowFunction(tokenList, isAsync);
            }

            return code.parseExpression(tokenList);
        }
        else if (token.isType(TokenType.KEYWORD))
        {
            if (isContextualKeyword(token.value))
            {
                const next = tokenList.next;
                const nextIsFunction = next !== undefined && (next.hasValue(Keyword.FUNCTION) || next.hasValue(Group.OPEN));

                if (token.hasValue(Keyword.ASYNC) && nextIsFunction)
                {
                    tokenList.step(); // Read away the async keyword

                    return this.parseNext(tokenList, true);
                }
                else if (next === undefined || classifier.isEndOfExpression(next))
                {
                    return code.parseExpression(tokenList);
                }
            }

            if (token.hasValue(Keyword.RETURN))
            {
                return code.parseExpression(tokenList);
            }

            if (isNotRootKeyword(token.value))
            {
                return code.parseExpression(tokenList);
            }

            return this.parseKeyword(tokenList, isAsync);
        }
        else if (token.isType(TokenType.REGEX))
        {
            return code.parseExpression(tokenList);
        }
        else if (token.hasValue(Group.OPEN))
        {
            const next = tokenList.peekAfterCollection(Group.OPEN, Group.CLOSE);

            if (next?.hasValue(Operator.ARROW))
            {
                return functions.parseArrowFunction(tokenList, isAsync);
            }

            return code.parseExpression(tokenList);
        }
        else if (token.hasValue(Scope.OPEN))
        {
            // Object value
            return code.parseExpression(tokenList);
        }
        else if (token.hasValue(List.OPEN))
        {
            // Array value
            return code.parseExpression(tokenList);
        }
        else if (token.hasValue(Operator.NOT) || token.hasValue(Operator.SUBTRACT))
        {
            // Logical not or negative number
            return code.parseExpression(tokenList);
        }
        else if (isDivider(token.value))
        {
            // Use cases:
            // - Terminator as end of statement
            // - Separator as multi declaration
            // - Scope as ternary else expression

            tokenList.step(); // Read away the divider

            return undefined;
        }

        throw new UnexpectedToken(token.value, token.start);
    }

    parseKeyword(tokenList: TokenList, isAsync = false): ESStatement | undefined
    {
        const token = tokenList.current;

        tokenList.step(); // Read away the keyword

        switch (token.value)
        {
            case Keyword.IMPORT:
                return this.#context.imports.parse(tokenList);

            case Keyword.EXPORT:
                return this.#context.exports.parse(tokenList);

            case Keyword.CLASS:
                return this.#context.classes.parse(tokenList);

            case Keyword.FUNCTION:
                return this.#context.functions.parseFunction(tokenList, isAsync);

            case Keyword.VAR:
                return this.#context.variables.parse(tokenList, 'var');

            case Keyword.LET:
                return this.#context.variables.parse(tokenList, 'let');

            case Keyword.CONST:
                return this.#context.variables.parse(tokenList, 'const');

            case Keyword.ASYNC:
                return this.parseNext(tokenList, true);

            default:
                throw new UnexpectedKeyword(token.value, token.start);
        }
    }
}
