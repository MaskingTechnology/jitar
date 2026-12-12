
import { ESArrowFunction, ESBlock, ESFunction, ESGeneratorFunction, ESParameter } from '../../model';

import Groups from '../definitions/Groups';
import Indicators from '../definitions/Indicators';
import Operators from '../definitions/Operators';
import Scopes from '../definitions/Scopes';

import type TokenList from '../models/TokenList';

import type ParserContext from './ParserContext';

export default class FunctionParser
{
    readonly #context: ParserContext;

    constructor(context: ParserContext)
    {
        this.#context = context;
    }

    parseFunction(tokenList: TokenList, isAsync: boolean): ESFunction
    {
        // Starts after the function keyword

        let token = tokenList.current;
        let identifier: string | undefined = undefined;
        let isGenerator = false;

        if (token.hasValue(Indicators.GENERATOR))
        {
            isGenerator = true;

            token = tokenList.step(); // Read away the generator operator
        }

        if (this.#context.classifier.isIdentifier(token))
        {
            identifier = token.value;

            tokenList.step(); // Read away the function identifier
        }

        const parameters = this.#context.bindings.parseParameters(tokenList);

        tokenList.expect(Scopes.OPEN);

        const body = this.#context.code.parseBlock(tokenList);

        if (isGenerator)
        {
            return new ESGeneratorFunction(identifier, parameters, body, isAsync);
        }

        return new ESFunction(identifier, parameters, body, isAsync);
    }

    parseArrowFunction(tokenList: TokenList, isAsync: boolean): ESArrowFunction
    {
        const parameters = this.#parseArrowParameters(tokenList);

        tokenList.expect(Operators.ARROW);
        tokenList.step(); // Read away the arrow

        const body = this.#parseArrowBody(tokenList);

        return new ESArrowFunction(parameters, body, isAsync);
    }

    #parseArrowParameters(tokenList: TokenList): ESParameter[]
    {
        const bindings = this.#context.bindings;

        if (tokenList.currentHasValue(Groups.OPEN))
        {
            return bindings.parseParameters(tokenList);
        }

        // Single parameter without a group (e.g. a => a + 1)
        const binding = bindings.parseBindingIdentifier(tokenList);

        return [new ESParameter(binding, undefined)];
    }

    #parseArrowBody(tokenList: TokenList): ESBlock
    {
        const code = this.#context.code;

        if (tokenList.currentHasValue(Scopes.OPEN))
        {
            return code.parseBlock(tokenList);
        }

        // Expression body (e.g. a => a + 1)
        const expression = code.parseExpression(tokenList);

        return new ESBlock(expression.code);
    }
}
