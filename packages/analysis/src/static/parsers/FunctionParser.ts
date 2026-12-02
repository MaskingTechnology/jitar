
import { ESBlock, ESFunction, ESArrowFunction, ESGeneratorFunction, ESParameter } from '../../model';

import Groups from '../definitions/Groups';
import Indicators from '../definitions/Indicators';
import Operators from '../definitions/Operators';
import Scopes from '../definitions/Scopes';

import ExpectedToken from '../errors/ExpectedToken';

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

        token = tokenList.current;

        if (token.hasValue(Scopes.OPEN) === false)
        {
            throw new ExpectedToken(Scopes.OPEN, token.start);
        }

        const body = this.#context.code.parseBlock(tokenList);

        if (isGenerator)
        {
            return new ESGeneratorFunction(identifier, parameters, body, isAsync);
        }

        return new ESFunction(identifier, parameters, body, isAsync);
    }

    parseArrowFunction(tokenList: TokenList, isAsync: boolean): ESArrowFunction
    {
        const bindings = this.#context.bindings;

        let token = tokenList.current;
        let parameters: ESParameter[];

        if (token.hasValue(Groups.OPEN))
        {
            parameters = bindings.parseParameters(tokenList);
        }
        else
        {
            const binding = bindings.parseBindingIdentifier(tokenList);
            const parameter = new ESParameter(binding, undefined);

            parameters = [parameter];
        }

        token = tokenList.current;

        if (token.hasValue(Operators.ARROW) === false)
        {
            throw new ExpectedToken(Operators.ARROW, token.start);
        }

        token = tokenList.step(); // Read away the arrow

        let body: ESBlock;

        if (token.hasValue(Scopes.OPEN))
        {
            body = this.#context.code.parseBlock(tokenList);
        }
        else
        {
            const expression = this.#context.code.parseExpression(tokenList);

            body = new ESBlock(expression.code);
        }

        return new ESArrowFunction(parameters, body, isAsync);
    }
}
