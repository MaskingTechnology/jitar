
import { VariableKinds } from '../../model';
import type { ESStatement } from '../../model';

import { isDivider } from '../definitions/Dividers';
import Groups from '../definitions/Groups';
import Keywords, { isRootKeyword } from '../definitions/Keywords';
import Operators from '../definitions/Operators';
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

        if (isDivider(token.value))
        {
            // Use cases:
            // - Terminator as end of statement
            // - Separator as multi declaration
            // - Scope as ternary else expression

            tokenList.step(); // Read away the divider

            return undefined;
        }

        if (this.#startsArrowFunction(tokenList))
        {
            return functions.parseArrowFunction(tokenList, isAsync);
        }

        if (token.hasValue(Keywords.ASYNC))
        {
            return this.#parseAsync(tokenList);
        }

        if (isRootKeyword(token.value))
        {
            return this.parseKeyword(tokenList, isAsync);
        }

        if (classifier.startsExpression(token))
        {
            return code.parseExpression(tokenList);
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

    #startsArrowFunction(tokenList: TokenList): boolean
    {
        const token = tokenList.current;

        if (token.isType(TokenTypes.IDENTIFIER))
        {
            // Single parameter (e.g. a => a + 1)
            return tokenList.nextHasValue(Operators.ARROW);
        }

        if (token.hasValue(Groups.OPEN))
        {
            // Parameter group (e.g. (a, b) => a + b)
            const next = tokenList.peekAfterCollection(Groups.OPEN, Groups.CLOSE);

            return next?.hasValue(Operators.ARROW) === true;
        }

        return false;
    }

    #parseAsync(tokenList: TokenList): ESStatement | undefined
    {
        // Async is a contextual keyword: it modifies the function that follows (e.g. async function, async () => {}),
        // or is an identifier on its own (e.g. async;)

        if (this.#isAsyncModifier(tokenList) === false)
        {
            return this.#context.code.parseExpression(tokenList);
        }

        tokenList.step(); // Read away the async keyword

        return this.parseNext(tokenList, true);
    }

    #isAsyncModifier(tokenList: TokenList): boolean
    {
        if (tokenList.nextHasValue(Keywords.FUNCTION))
        {
            // Checked separately, because function is a root keyword, and those also end an expression
            return true;
        }

        const next = tokenList.next;

        return next !== undefined
            && this.#context.classifier.isEndOfExpression(next) === false;
    }
}
