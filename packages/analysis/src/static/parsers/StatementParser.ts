
import type { ESStatement } from '../../model';
import { VariableKinds } from '../../model';

import { isDivider } from '../definitions/Dividers';
import Groups from '../definitions/Groups';
import Keywords, { isContextualKeyword, isNotRootKeyword } from '../definitions/Keywords';
import Lists from '../definitions/Lists';
import Operators from '../definitions/Operators';
import Scopes from '../definitions/Scopes';
import TokenTypes from '../definitions/TokenTypes';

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
        else if (token.isType(TokenTypes.IDENTIFIER))
        {
            const next = tokenList.next;

            if (next?.hasValue(Operators.ARROW) === true)
            {
                return functions.parseArrowFunction(tokenList, isAsync);
            }

            return code.parseExpression(tokenList);
        }
        else if (token.isType(TokenTypes.KEYWORD))
        {
            if (isContextualKeyword(token.value))
            {
                const next = tokenList.next;
                const nextIsFunction = next !== undefined && (next.hasValue(Keywords.FUNCTION) || next.hasValue(Groups.OPEN));

                if (token.hasValue(Keywords.ASYNC) && nextIsFunction)
                {
                    tokenList.step(); // Read away the async keyword

                    return this.parseNext(tokenList, true);
                }
                else if (next === undefined || classifier.isEndOfExpression(next))
                {
                    return code.parseExpression(tokenList);
                }
            }

            if (token.hasValue(Keywords.RETURN))
            {
                return code.parseExpression(tokenList);
            }

            if (isNotRootKeyword(token.value))
            {
                return code.parseExpression(tokenList);
            }

            return this.parseKeyword(tokenList, isAsync);
        }
        else if (token.isType(TokenTypes.REGEX))
        {
            return code.parseExpression(tokenList);
        }
        else if (token.hasValue(Groups.OPEN))
        {
            const next = tokenList.peekAfterCollection(Groups.OPEN, Groups.CLOSE);

            if (next?.hasValue(Operators.ARROW) === true)
            {
                return functions.parseArrowFunction(tokenList, isAsync);
            }

            return code.parseExpression(tokenList);
        }
        else if (token.hasValue(Scopes.OPEN))
        {
            // Object value
            return code.parseExpression(tokenList);
        }
        else if (token.hasValue(Lists.OPEN))
        {
            // Array value
            return code.parseExpression(tokenList);
        }
        else if (token.hasValue(Operators.NOT) || token.hasValue(Operators.SUBTRACT))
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
            case Keywords.IMPORT:
                return this.#context.imports.parse(tokenList);

            case Keywords.EXPORT:
                return this.#context.exports.parse(tokenList);

            case Keywords.CLASS:
                return this.#context.classes.parse(tokenList);

            case Keywords.FUNCTION:
                return this.#context.functions.parseFunction(tokenList, isAsync);

            case Keywords.VAR:
                return this.#context.variables.parse(tokenList, VariableKinds.VAR);

            case Keywords.LET:
                return this.#context.variables.parse(tokenList, VariableKinds.LET);

            case Keywords.CONST:
                return this.#context.variables.parse(tokenList, VariableKinds.CONST);

            case Keywords.ASYNC:
                return this.parseNext(tokenList, true);

            default:
                throw new UnexpectedKeyword(token.value, token.start);
        }
    }
}
